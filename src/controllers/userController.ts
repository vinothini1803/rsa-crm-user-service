import utils from "../lib/utils";
import { Op, Transaction, where } from "sequelize";
import {
  PermissionRole,
  Role,
  User,
  Permission,
  Fcmtoken,
  AttendanceLog,
  AttendanceVehicleLog,
  Attachment,
  AttendanceExtendLog,
  UserLogins,
  UserClient,
  UserLog,
  UserBreakLogs,
} from "../database/models/index";
import mailer from "../utils/mailer";
import crypto from "crypto";
import { Validator } from "node-input-validator";
import moment from "moment-timezone";
import config from "../config/config.json";
import axios from "axios";
import { sequelize } from "../database/database";
import RequestValidator from "../lib/requestValidator";
import { sendSms, smsInfo } from "../utils/sms";

//API with endpoint (Master Service)
const masterService = `${config.MasterService.host}:${config.MasterService.port}/${config.MasterService.version}/${config.MasterService.serviceAccess.master}`;
const endpointMaster = config.MasterService.endpoint;

//API with endpoint (Case Service);
const caseServiceUrl = `${config.caseService.host}:${config.caseService.port}/${config.caseService.version}/${config.caseService.serviceAccess.case}`;
const caseServiceEndpoint = config.caseService.endpoint;

class UserController {
  private static defaultLimit: number = 10;
  private static defaultOffset: number = 0;

  constructor() { }

  public async register(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        code: "required",
        name: "required",
        userName: "required",
        mobileNumber: "required|numeric|minLength:10|maxLength:10",
        email: "email",
        password: "string",
        role: "required|string",
      };
      const v = new Validator(payload, validatorRules);
      const matched = await v.check();
      if (!matched) {
        res.status(422).send(v.errors);
      } else {
        User.findOne({
          where: {
            [Op.or]: [
              { code: payload.code },
              { userName: payload.userName },
              { mobileNumber: payload.mobileNumber },
              { email: payload.email },
            ],
          },
        })
          .then(async (userFound: any) => {
            const saltHash = utils.genPassword(req.body.password);
            if (!userFound) {
              const user: any = {
                code: payload.code,
                name: payload.name,
                mobileNumber: payload.mobileNumber,
                userName: payload.userName,
                email: payload.email,
                password: saltHash.hash,
                salt: saltHash.salt,
                role: payload.role,
              };

              const newUser = await User.create(user);

              newUser
                .save()
                .then(() => {
                  console.log("user sucess");
                })
                .catch((err: any) => {
                  console.log("user", err);
                });

              return res.json({
                success: true,
                message: "successfully registered!",
              });
            } else {
              return res.status(200).json({
                success: false,
                error: "user already exists please login",
              });
            }
          })
          .catch((err: any) => {
            return res.json({ success: false, error: err });
          });
      }
    } catch (err) {
      return res.json({ success: false, error: err });
    }
  }
  public async login(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        username: "required",
        password: "string",
        from: "string",
        otp: "string|digits:4",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      if (payload.from == "mobile") {
        if (!payload.otp) {
          return res.status(200).json({
            success: false,
            error: "OTP is required",
          });
        }
      } else {
        if (!payload.password) {
          return res.status(200).json({
            success: false,
            error: "Password is required",
          });
        }
      }

      User.findOne({
        where: {
          [Op.or]: [{ username: payload.username }],
        },
        include: {
          model: Role,
          required: true,
          attributes: ["id", "name"],
          include: [
            {
              model: PermissionRole,
              as: "permissions",
              required: false,
              attributes: ["id", "permissionId"],
            },
          ],
        },
      })
        .then(async (user: any) => {
          // console.log(user);
          if (!user) {
            return res
              .status(200)
              .json({ success: false, error: "Invalid login credentials" });
          }

          let isValid = null;
          if (payload.from == "mobile") {
            const isUserValid: any = await User.findOne({
              where: {
                userName: payload.username,
                otp: payload.otp,
              },
            });
            isValid = isUserValid ? true : false;
          } else {
            isValid = utils.validPassword(
              payload.password,
              user.dataValues.password,
              user.dataValues.salt
            );
          }

          if (isValid) {
            let showPasswordExpiryAlert = false;
            let passwordExpiryAlertContent = "";
            if (payload.from != "mobile") {
              //CHECK USER IS ALREADY LOGGED IN OR NOT
              if (user.dataValues.isLoggedIn) {
                // Reset old session flags to allow new login
                // The tokenVersion increment during login will automatically invalidate the old session's token
                await User.update(
                  { isLoggedIn: 0, tokenExpiryAt: null },
                  {
                    where: {
                      id: user.dataValues.id,
                    }
                  }
                );
              }

              //CHECK PASSWORK EXPIRED OR NOT
              if (
                user.dataValues.passwordExpiredAt &&
                utils.isPasswordExpired(user.dataValues.passwordExpiredAt)
              ) {
                return res.status(200).json({
                  success: false,
                  isPasswordExpired: true,
                  error:
                    "Your password has been expired. Kindly reset your password.",
                });
              }

              //PASSWORD EXPIRY ALERT BEFORE THE EXPIRY DATE
              if (user.dataValues.passwordExpiredAt) {
                const currentDate = moment()
                  .tz("Asia/Kolkata")
                  .format("YYYY-MM-DD HH:mm:ss");
                const expiryDate = moment
                  .tz(user.dataValues.passwordExpiredAt, "Asia/Kolkata")
                  .subtract(process.env.EXPIRY_ALERT_DAYS, "days")
                  .format("YYYY-MM-DD HH:mm:ss");

                if (currentDate >= expiryDate) {
                  showPasswordExpiryAlert = true;
                  passwordExpiryAlertContent = `Your password is going to expire on ${moment
                    .tz(user.dataValues.passwordExpiredAt, "Asia/Kolkata")
                    .format("DD-MM-YYYY")} at ${moment
                      .tz(user.dataValues.passwordExpiredAt, "Asia/Kolkata")
                      .format("hh:mm A")}. Kindly reset your password.`;
                }
              }
            }

            //PERMISSION
            if (user.role.permissions.length > 0) {
              const permissionIds = user.role.permissions.map(
                (permission: any) => permission.dataValues.permissionId
              );
              const permissionDetails = await Permission.findAll({
                attributes: ["id", "name"],
                where: {
                  id: {
                    [Op.in]: permissionIds,
                  },
                },
              });

              if (permissionDetails.length > 0) {
                for (const permissionVal of user.role.permissions) {
                  const permission = permissionDetails.find(
                    (p: any) =>
                      p.dataValues.id == permissionVal.dataValues.permissionId
                  );
                  permissionVal.dataValues.name = permission
                    ? permission.dataValues.name
                    : null;
                }
              }
            }

            let entityData = null;
            //IF USER TYPE IS ASP MECHANIC
            if (user.dataValues.userTypeId == 143) {
              const getAspMechanicDetail: any = await axios.get(
                `${masterService}/${endpointMaster.aspMechanics.getAspMechanicDetails}?aspMechanicId=${user.dataValues.entityId}`
              );
              if (getAspMechanicDetail?.data?.success) {
                entityData = getAspMechanicDetail.data.data;
              }
            } else if (user.dataValues.userTypeId == 144) {
              //OWN PATROL VEHICLE HELPER
              const getOwnPatrolVehicleHelperDetail: any = await axios.get(
                `${masterService}/${endpointMaster.ownPatrolVehicleHelper.getById}?id=${user.dataValues.entityId}`
              );
              if (getOwnPatrolVehicleHelperDetail?.data?.success) {
                entityData = getOwnPatrolVehicleHelperDetail.data.data;
              }
            } else if (user.dataValues.userTypeId == 142) {
              //IF USER TYPE IS ASP
              const getASPDetail: any = await axios.get(
                `${masterService}/${endpointMaster.asps.getAspDetails}?aspId=${user.dataValues.entityId}`
              );
              if (getASPDetail?.data?.success) {
                entityData = getASPDetail.data.data;
              }
            }

            //Create user log
            // Enable allowPrivate for development, UAT, and test environments
            const allowPrivate = process.env.NODE_ENV === 'development' ||
              process.env.NODE_ENV === 'uat' ||
              process.env.NODE_ENV === 'test';
            let clientIP = utils.getClientIP(req, {
              trustProxy: true,
              allowPrivate: allowPrivate
            });

            // Fallback: if IP is still null, try direct access to req properties
            if (!clientIP) {
              // Try Express's req.ip directly (accept localhost IPs in development)
              if (req.ip) {
                clientIP = req.ip;
                // Handle IPv6-mapped IPv4 addresses
                if (clientIP && clientIP.startsWith('::ffff:')) {
                  clientIP = clientIP.substring(7);
                }
              }
              // Try socket remoteAddress as last resort
              else if (req.connection?.remoteAddress) {
                clientIP = req.connection.remoteAddress;
                // Handle IPv6-mapped IPv4 addresses
                if (clientIP && clientIP.startsWith('::ffff:')) {
                  clientIP = clientIP.substring(7);
                }
              }
              else if (req.socket?.remoteAddress) {
                clientIP = req.socket.remoteAddress;
                // Handle IPv6-mapped IPv4 addresses
                if (clientIP && clientIP.startsWith('::ffff:')) {
                  clientIP = clientIP.substring(7);
                }
              }
            }

            //IF PREVIOUS USER LOG OUT DATETIME IS NULL THEN UPDATE IT AS CURRENT DATE TIME
            const previousUserLog = await UserLog.findOne({
              attributes: ["id", "logoutDateTime"],
              where: {
                userId: user.dataValues.id,
              },
              order: [["id", "DESC"]],
            });

            if (previousUserLog && !previousUserLog.dataValues.logoutDateTime) {
              await UserLog.update(
                { logoutDateTime: new Date() },
                {
                  where: {
                    id: previousUserLog.dataValues.id,
                  },
                }
              );
            }

            user.dataValues.userLogId = null;
            payload.ip = clientIP || null; // Ensure we set it even if null
            const userLogCreateResponse: any = await createUserLog(
              user,
              payload
            );
            if (userLogCreateResponse.success) {
              user.dataValues.userLogId = userLogCreateResponse.userLogId;
            }

            // Increment tokenVersion to invalidate old sessions
            user.dataValues.tokenVersion = (user.dataValues.tokenVersion || 0) + 1;
            const tokenObject = utils.issueJWT(user);
            const userData = {
              id: user.dataValues.id,
              name: user.dataValues.name,
              code: user.dataValues.code,
              userName: user.dataValues.userName,
              email: user.dataValues.email,
              mobileNumber: user.dataValues.mobileNumber,
              userTypeId: user.dataValues.userTypeId,
              entityId: user.dataValues.entityId,
              role: user.dataValues.role,
              isNewUser: user.dataValues.isNewUser,
              profileName: user.dataValues.profileName,
              entityData: entityData,
              inShift: user.dataValues.inShift,
              levelId: user.dataValues.levelId,
              userLogId: user.dataValues.userLogId,
            };

            const response: any = {
              success: true,
              user: userData,
              expiresIn: tokenObject.expires,
              token: tokenObject.token,
              showPasswordExpiryAlert,
              passwordExpiryAlertContent,
            };

            await Promise.all([
              user.dataValues.roleId == 3 &&
              updateUserLogin(payload, user.dataValues.id), // update user login and shift status
              //REMOVE OLD FCM TOKENS
              removeOldFcmTokens(user.dataValues.id),
              //UPDATE LAST LOGIN DATE TIME
              User.update(
                {
                  lastLoginDateTime: new Date(),
                  lastLogoutDateTime: null,
                  isLoggedIn: 1,
                  tokenExpiryAt: tokenObject.expiryDate,
                  tokenVersion: user.dataValues.tokenVersion
                },
                {
                  where: {
                    id: user.dataValues.id,
                  },
                }
              ),
            ]);
            return res.status(200).json(response);
          } else {
            return res
              .status(200)
              .json({ success: false, error: "Invalid login credentials" });
          }
        })
        .catch((err: any) => {
          return res.status(500).json({
            success: false,
            error: err.message,
          });
        });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  public async getAuthToken(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        userId: "required",
      };
      const v = new Validator(payload, validatorRules);
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(validatorRules).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const user: any = await User.findOne({
        where: {
          id: payload.userId,
        },
        attributes: ["id", "roleId", "name", "code"],
        include: {
          model: Role,
          required: true,
          attributes: ["id", "name"],
        },
      });
      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User Not Found",
        });
      }
      const tokenObject = utils.issueJWT(user);
      const userData = {
        id: user.dataValues.id,
        name: user.dataValues.name,
        code: user.dataValues.code,
      };
      const response: any = {
        success: true,
        user: userData,
        token: tokenObject.token,
      };
      return res.status(200).json(response);
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  //NEW USER CHANGE PASSWORD
  public async changePassword(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        userId: "required|numeric",
        oldPassword: "required|string",
        newPassword: "required|string",
        hasTermsAndCondition: "required|numeric",
      };
      const v = new Validator(payload, validatorRules);
      const matched = await v.check();
      if (!matched) {
        res.status(200).json({ success: false, error: v.errors });
      }

      const user = await User.findOne({
        where: {
          id: payload.userId,
        },
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User Not Found",
        });
      }

      //CHECK GIVEN OLD PASSWORD IS VALID OR NOT
      const isValidUser = utils.validPassword(
        payload.oldPassword,
        user.dataValues.password,
        user.dataValues.salt
      );
      if (isValidUser) {
        // CHECK IF NEW PASSWORD IS SAME AS OLD PASSWORD
        const isSamePassword = utils.checkPassword(
          payload.newPassword,
          user.dataValues.password,
          user.dataValues.salt
        );
        if (isSamePassword) {
          return res.status(200).json({
            success: false,
            error: "New password cannot be the same as the old password",
          });
        }

        if (
          !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(payload.newPassword)
        ) {
          return res.status(200).json({
            success: false,
            error: "Password must be at least 12 characters long and contain at least one uppercase letter, one lowercase letter, and one special character",
          });
        }

        const saltHash = utils.genPassword(payload.newPassword);

        const updateData: any = {
          isNewUser: 0,
          password: saltHash.hash,
          salt: saltHash.salt,
          passwordUpdatedAt: new Date(),
          passwordExpiredAt: utils.setPasswordExpiration(
            user.dataValues.roleId
          ),
          tokenVersion: user.dataValues.tokenVersion + 1,
        };
        if (payload.hasTermsAndCondition) {
          updateData.termsAndConditionAcceptedBy = payload.userId;
          updateData.termsAndConditionAcceptedAt = new Date();
        }

        await User.update(
          { ...updateData },
          {
            where: {
              id: payload.userId,
            },
          }
        );

        const updatedUser: any = await User.findOne({
          where: {
            id: payload.userId,
          },
          include: {
            model: Role,
            required: true,
            attributes: ["id", "name"],
            include: [
              {
                model: PermissionRole,
                as: "permissions",
                required: false,
                attributes: ["id", "permissionId"],
              },
            ],
          },
        });

        //PERMISSION
        if (updatedUser.role.permissions.length > 0) {
          const permissionIds = updatedUser.role.permissions.map(
            (permission: any) => permission.dataValues.permissionId
          );
          const permissionDetails = await Permission.findAll({
            attributes: ["id", "name"],
            where: {
              id: {
                [Op.in]: permissionIds,
              },
            },
          });
          if (permissionDetails.length > 0) {
            for (const permissionVal of updatedUser.role.permissions) {
              const permission = permissionDetails.find(
                (p: any) =>
                  p.dataValues.id == permissionVal.dataValues.permissionId
              );
              permissionVal.dataValues.name = permission
                ? permission.dataValues.name
                : null;
            }
          }
        }

        const tokenObject = utils.issueJWT(updatedUser);

        let entityData = null;
        //IF USER TYPE IS ASP MECHANIC
        if (updatedUser.dataValues.userTypeId == 143) {
          const getAspMechanicDetail: any = await axios.get(
            `${masterService}/${endpointMaster.aspMechanics.getAspMechanicDetails}?aspMechanicId=${updatedUser.dataValues.entityId}`
          );
          if (getAspMechanicDetail?.data?.success) {
            entityData = getAspMechanicDetail.data.data;
          }
        } else if (updatedUser.dataValues.userTypeId == 144) {
          //OWN PATROL VEHICLE HELPER
          const getOwnPatrolVehicleHelperDetail: any = await axios.get(
            `${masterService}/${endpointMaster.ownPatrolVehicleHelper.getById}?id=${updatedUser.dataValues.entityId}`
          );
          if (getOwnPatrolVehicleHelperDetail?.data?.success) {
            entityData = getOwnPatrolVehicleHelperDetail.data.data;
          }
        } else if (updatedUser.dataValues.userTypeId == 142) {
          //IF USER TYPE IS ASP
          const getASPDetail: any = await axios.get(
            `${masterService}/${endpointMaster.asps.getAspDetails}?aspId=${updatedUser.dataValues.entityId}`
          );
          if (getASPDetail?.data?.success) {
            entityData = getASPDetail.data.data;
          }
        }

        const userData = {
          id: updatedUser.dataValues.id,
          name: updatedUser.dataValues.name,
          code: updatedUser.dataValues.code,
          userName: updatedUser.dataValues.userName,
          email: updatedUser.dataValues.email,
          mobileNumber: updatedUser.dataValues.mobileNumber,
          userTypeId: updatedUser.dataValues.userTypeId,
          entityId: updatedUser.dataValues.entityId,
          entityData: entityData,
          role: updatedUser.dataValues.role,
          isNewUser: updatedUser.dataValues.isNewUser,
          profileName: updatedUser.dataValues.profileName,
          inShift: updatedUser.dataValues.inShift,
          levelId: updatedUser.dataValues.levelId,
        };

        const response: any = {
          success: true,
          user: userData,
          expiresIn: tokenObject.expires,
          token: tokenObject.token,
        };
        return res.status(200).json(response);
      } else {
        return res.status(200).json({
          success: false,
          error: "Invalid Credentials",
        });
      }
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  public async logout(req: any, res: any) {
    try {
      const payload = req.body;
      const validateData = {
        userId: "required|numeric",
        fcmToken: "string",
        userLogId: "numeric",
      };
      const v = new Validator(payload, validateData);
      const matched = await v.check();
      if (!matched) {
        let errors: any = [];
        for (const key of Object.keys(validateData)) {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        }
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      if (payload.fcmToken) {
        const userFcmTokenExists = await Fcmtoken.findOne({
          where: {
            userId: payload.userId,
            [Op.and]: [
              { fcmToken: payload.fcmToken },
              {
                fcmToken: {
                  [Op.notLike]: "%invalid token%", // Exclude invalid tokens from the list
                },
              },
            ],
          },
        });
        if (!userFcmTokenExists) {
          return res.status(200).json({
            success: false,
            error: "User FCM token not found",
          });
        }
        userFcmTokenExists.destroy();
      }

      //UPDATE LAST LOGOUT DATE TIME
      await Promise.all([
        User.update(
          { lastLogoutDateTime: new Date(), isLoggedIn: 0, tokenExpiryAt: null },
          {
            where: {
              id: payload.userId,
            },
          }),
        UserLogins.update(
          { userStatus: 1055, userStatusMode: 0, loggedOutAt: new Date() },
          { where: { userId: payload.userId } }
        ),
        payload.userLogId ?
          updateUserLog({
            userLogId: payload.userLogId,
          }) : Promise.resolve(null),
      ]);

      return res.status(200).json({
        success: true,
        message: "User FCM token deleted successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
  public async updateUser(req: any, res: any) {
    try {
      const user_id = req.body.id;
      const payload = req.body;
      const findUser = await User.findByPk(user_id);
      if (!findUser) {
        return res
          .status(200)
          .json({ success: false, error: "User ID does not exist" });
      } else {
        const validatorRules = {
          id: "string",
          code: "required",
          name: "required",
          userName: "required",
          mobileNumber: "required|numeric|minLength:10|maxLength:10",
          email: "email",
          password: "string",
        };
        const v = new Validator(payload, validatorRules);
        const matched = await v.check();
        if (!matched) {
          res.status(422).send(v.errors);
        } else {
          User.findOne({
            where: {
              email: payload.email,
              id: { [Op.ne]: user_id },
            },
          })
            .then(async (userFound: any) => {
              const saltHash = utils.genPassword(req.body.password);
              if (!userFound) {
                const user: any = {
                  code: payload.code,
                  name: payload.name,
                  mobileNumber: payload.mobileNumber,
                  userName: payload.userName,
                  email: payload.email,
                  password: saltHash.hash,
                  salt: saltHash.salt,
                };

                const updateUser = await User.update(user, {
                  where: { id: payload.id },
                });
                // updateUser.update()
                // .then(() => {
                //     console.log('user sucess');
                // }).catch((err: any) => {
                //     console.log('user', err);
                // });
                return res.json({
                  success: true,
                  message: "successfully updated!",
                });
              } else {
                return res
                  .status(200)
                  .json({ success: false, error: "user email already exists" });
              }
            })
            .catch((err: any) => {
              return res.json({ success: false, error: err });
            });
        }
      }
    } catch (err) {
      return res.json({ success: false, error: err });
    }
  }
  public async getUsers(req: any, res: any) {
    try {
      const { limit, offset, userTypeId, l2AgentOnly, callCenterId } =
        req.query;

      // Set default values if parameters are not provided or are invalid
      const where: any = {};

      if (userTypeId) {
        where.userTypeId = userTypeId;
      }

      //GET L2 AGENT HANDLER ONLY
      if (l2AgentOnly && l2AgentOnly == "true") {
        where.levelId = {
          [Op.in]: [1046, 1047],
        };
      }

      if (callCenterId) {
        where.callCenterId = callCenterId;
      }

      // Limitation value setup
      let limitValue: number = UserController.defaultLimit;

      if (limit !== undefined) {
        const parsedLimit = parseInt(limit);
        if (!isNaN(parsedLimit) && Number.isInteger(parsedLimit)) {
          limitValue = parsedLimit;
        }
      }

      // Offset value config
      let offsetValue: number = UserController.defaultOffset;

      if (offset !== undefined) {
        const parsedOffset = parseInt(offset);
        if (!isNaN(parsedOffset) && Number.isInteger(parsedOffset)) {
          offsetValue = parsedOffset;
        }
      }

      const users = await User.findAll({
        where,
        attributes: ["id", "name"],
        order: [["id", "asc"]],
        limit: limitValue,
        offset: offsetValue,
      });

      if (users.length === 0) {
        return res.status(200).json({
          success: false,
          error: "No data found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Data fetched successfully",
        data: users,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
  public async getUser(req: any, res: any) {
    try {
      const userId = req.body.id;
      const paranoid = req.body?.setParanoidFalse == true ? false : true;

      const user: any = await User.findOne({
        where: {
          id: userId,
        },
        paranoid: paranoid,
        include: [
          {
            model: User,
            as: "serviceZm",
            attributes: ["id", "code", "name", "mobileNumber", "serviceNmId"],
            required: false,
            include: [
              {
                model: User,
                as: "serviceNm",
                attributes: ["id", "code", "name", "mobileNumber"],
                required: false,
              },
            ],
          },
          {
            model: Role,
            as: "role",
            attributes: ["id", "name"],
            required: false,
          },
        ],
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      //USE ONLY FOR MANAGER APP
      const getUserRegionalManagers = await utils.getRegionalManagers(user);
      user.dataValues.regionalManagers = [];
      if (getUserRegionalManagers && getUserRegionalManagers.success) {
        user.dataValues.regionalManagers = getUserRegionalManagers.data;
      }

      //USER ROLE PERMISSIONS
      const rolePermissions: any = await PermissionRole.findAll({
        attributes: ["id", "permissionId"],
        where: {
          roleId: user.roleId,
        },
      });

      let permissions: any = [];
      if (rolePermissions && rolePermissions.length > 0) {
        const rolePermissionIds = rolePermissions.map(
          (rolePermission: any) => rolePermission.permissionId
        );
        permissions = await Permission.findAll({
          attributes: ["id", "name"],
          where: {
            id: {
              [Op.in]: rolePermissionIds,
            },
          },
        });
      }
      user.dataValues.permissions = permissions;

      return res.status(200).json({
        success: true,
        message: "User found",
        user: user,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }
  //GET ENTITY USER
  public async getEntityUser(req: any, res: any) {
    try {
      const { userTypeId, entityId } = req.query;
      const entityUser = await User.findOne({
        where: {
          userTypeId: userTypeId,
          entityId: entityId,
        },
        include: {
          model: Role,
        },
      });
      if (!entityUser) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      let entityData = null;
      let attendance = null;
      //FETCHING THE RECENT ATTENDANCE LOG DETAILS
      if (userTypeId == 143 || userTypeId == 144) {
        //ASP MECHANIC OR OWN PATROL VEHICLE HELPER
        const getRecentAttendanceResponse = await getRecentAttendance(
          entityUser.dataValues.id
        );

        let ownPatrolVehicleId = null;
        if (getRecentAttendanceResponse.success) {
          attendance = getRecentAttendanceResponse.recentAttendance;

          attendance.dataValues.ownPatrolVehicle = null;
          ownPatrolVehicleId = attendance.dataValues.vehicleId;
        }

        //MASTER LEVEL DETAILS
        const masterDetailRequests: any = {};
        masterDetailRequests.ownPatrolVehicleId = ownPatrolVehicleId;
        if (userTypeId == 143) {
          //ASP MECHANIC
          masterDetailRequests.aspMechanicId = entityId;
        } else if (userTypeId == 144) {
          //OWN PATROL VEHICLE HELPER
          masterDetailRequests.ownPatrolVehicleHelperId = entityId;
        }
        //GET MASTER DETAILS OF ASP MECHANIC / OWN PATROL VEHICLE HELPER AND OWN PATROL VEHICLE
        const masterDetailResponse = await axios.post(
          `${masterService}/${endpointMaster.attendanceGetMasterDetails}`,
          masterDetailRequests
        );
        if (masterDetailResponse.data.success) {
          entityData =
            userTypeId == 143
              ? masterDetailResponse.data.data.aspMechanicData
              : masterDetailResponse.data.data.ownPatrolVehicleHelperData;
          if (attendance) {
            attendance.dataValues.ownPatrolVehicle =
              masterDetailResponse.data.data.ownPatrolVehicleData;
          }
        }
      }

      return res.status(200).json({
        success: true,
        message: "User found",
        user: entityUser,
        entityData: entityData,
        attendance: attendance,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
  public async updateUserPassword(req: any, res: any) {
    try {
      const user_id = req.body.id;
      const payload = req.body;
      const findUser = await User.findByPk(user_id);
      if (!findUser) {
        return res
          .status(200)
          .json({ success: false, error: "user id doesnot exist" });
      } else {
        const validatorRules = {
          id: "string",
          password: "string",
        };
        const v = new Validator(payload, validatorRules);
        const matched = await v.check();
        if (!matched) {
          res.status(422).send(v.errors);
        } else {
          const saltHashold = utils.genPassword(req.body.password);
          User.findOne({
            where: {
              password: saltHashold,
              id: { [Op.ne]: user_id },
            },
          })
            .then(async (userFound: any) => {
              // console.log(User);
              const saltHash = utils.genPassword(req.body.password);
              if (!userFound) {
                const user: any = {
                  code: payload.code,
                  name: payload.name,
                  mobileNumber: payload.mobileNumber,
                  userName: payload.userName,
                  email: payload.email,
                  password: saltHash.hash,
                  salt: saltHash.salt,
                };

                const updateUser = await User.update(user, {
                  where: { id: payload.id },
                });
                // updateUser.update()
                // .then(() => {
                //     console.log('user sucess');
                // }).catch((err: any) => {
                //     console.log('user', err);
                // });
                return res.json({
                  success: true,
                  message: "successfully updated!",
                });
              } else {
                return res
                  .status(200)
                  .json({ success: false, error: "user email already exists" });
              }
            })
            .catch((err: any) => {
              return res.json({ success: false, error: err });
            });
        }
      }
    } catch (err) {
      return res.json({ success: false, message: err });
    }
  }

  public async getCallCenterByAgent(req: any, res: any) {
    try {
      const { agentId } = req.query;

      const agent: any = await User.findByPk(agentId);
      if (agent == null) {
        return res
          .status(200)
          .json({ success: false, error: "Agent not found" });
      }
      return res.status(200).json({
        success: true,
        message: "Agent found",
        callCenterId: agent.callCenterId,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getClientsByUser(req: any, res: any) {
    try {
      const { userIds } = req.body;

      const userClients: any = await UserClient.findAll({
        attributes: ["clientId"],
        where: {
          userId: {
            [Op.in]: userIds,
          },
        },
      });

      return res.status(200).json({
        success: true,
        userClients: userClients,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async sendLoginCredentialMailToUser(req: any, res: any) {
    try {
      //TAKE USERS WHO ARE NOT RECEIVING LOGIN CREDENTIAL MAIL
      const users: any = await User.findAll({
        where: {
          [Op.and]: [
            { isLoginCredentialMailSent: 0 },
            {
              email: {
                [Op.not]: null,
              },
            },
          ],
        },
        attributes: ["id", "name", "userName", "email"],
      });

      if (users.length === 0) {
        return res.status(200).json({
          success: false,
          error: "Users not found",
        });
      }

      for (const user of users) {
        const sendMailResponse = await mailer.sendLoginCredentialEmail(
          user,
          "Road Care Pro - Login Details"
        );
        if (sendMailResponse.success) {
          await User.update(
            { isLoginCredentialMailSent: 1 },
            {
              where: { id: user.id },
            }
          );
        }
      }
      return res.status(200).json({
        success: true,
        message: "Mail sent successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async forgotPassword(req: any, res: any) {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        userName: "required|string",
        emailOrMobile: "required|string",
      });
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(payload).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { userName, emailOrMobile } = payload;
      const emailOrMobileValidationResponse = validateInput(emailOrMobile);
      if (!emailOrMobileValidationResponse.success) {
        return res.status(200).json({
          success: false,
          error: emailOrMobileValidationResponse.error,
        });
      }

      let where: any = {};
      where.userName = userName;
      //EMAIL TYPE
      if (emailOrMobileValidationResponse.inputType == "email") {
        where.email = emailOrMobile;
      } else {
        //MOBILE NUMBER TYPE
        where.mobileNumber = emailOrMobile;
      }

      const user: any = await User.findOne({
        where,
        attributes: ["id", "email", "userName"],
      });
      if (!user) {
        return res.status(200).json({
          success: false,
          error: "Invalid login credentials",
        });
      }

      const resetToken = crypto.randomBytes(32).toString("hex");
      //10 MINUTES
      const resetTokenExpiryDate = moment
        .tz(addMinutes(new Date(), 10), "Asia/Kolkata")
        .toDate();

      //TOKEN SAVE
      user.resetToken = resetToken;
      user.resetTokenExpiryDate = resetTokenExpiryDate;
      user.save();

      //SEND RESET PASSWORD MAIL
      const portalLogoUrl = `${process.env.API_GATEWAY_URL}images/portalLogo.png`;
      const resetPasswordLink = `${process.env.FRONT_END_URL}reset-password?token=${resetToken}&id=${user.dataValues.id}`;
      const emailSubject = "Road Care Pro - Reset Password Link";
      const toEmailAddress = user.dataValues.email;
      const sendMailResponse = await mailer.sendResetForgotPasswordEmail(
        resetPasswordLink,
        emailSubject,
        toEmailAddress,
        portalLogoUrl
      );
      if (!sendMailResponse.success) {
        return res.status(200).json({
          success: false,
          error: sendMailResponse.error,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Reset password link email sent successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async resetPassword(req: any, res: any) {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        id: "required|numeric",
        resetToken: "required|string",
        newPassword: "required|string",
      });
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(payload).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { resetToken, newPassword, id } = payload;
      const user: any = await User.findOne({
        where: {
          id: id,
          resetToken: resetToken,
          resetTokenExpiryDate: {
            [Op.gt]: moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss"),
          },
        },
        attributes: [
          "id",
          "email",
          "userName",
          "password",
          "salt",
          "roleId",
          "tokenVersion",
        ],
      });
      if (!user) {
        return res.status(200).json({
          success: false,
          tokenExpired: true,
          error: "Invalid or expired token",
        });
      }

      if (
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(newPassword)
      ) {
        return res.status(200).json({
          success: false,
          error: "Password must be at least 12 characters long and contain at least one uppercase letter, one lowercase letter, and one special character",
        });
      }

      // CHECK IF NEW PASSWORD IS SAME AS OLD PASSWORD
      const isSamePassword = utils.checkPassword(
        newPassword,
        user.dataValues.password,
        user.dataValues.salt
      );
      if (isSamePassword) {
        return res.status(200).json({
          success: false,
          error: "New password cannot be the same as the old password",
        });
      }

      const saltHash = utils.genPassword(newPassword);
      user.password = saltHash.hash;
      user.salt = saltHash.salt;
      user.passwordUpdatedAt = new Date();
      user.passwordExpiredAt = utils.setPasswordExpiration(
        user.dataValues.roleId
      );
      user.resetToken = null;
      user.resetTokenExpiryDate = null;
      user.tokenVersion = user.tokenVersion + 1;
      user.save();

      return res.status(200).json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async generatePassword(req: any, res: any) {
    try {
      const { username } = req.query;
      const saltHash = utils.genPassword(username);
      const userData = {
        username: username,
        password: saltHash.hash,
        salt: saltHash.salt,
      };
      return res.status(200).json({
        success: true,
        data: userData,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getUserByUserName(req: any, res: any) {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        userName: "required|string",
      });
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(payload).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const userName = payload.userName.trim();
      const userExist: any = await User.findOne({
        where: { userName: userName },
        attributes: ["id", "name"],
        paranoid: false,
      });
      if (!userExist) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "User found",
        data: userExist,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async createImportDataAsUser(req: any, res: any) {
    try {
      const inputData = req.body;
      let newRecordsCreated = 0;

      await Promise.all(
        inputData.map(async (data: any) => {
          //Set RoleId and UserTypeId
          if (data.role === "dealer") {
            data.userName = data.code;
            data.roleId = 2;
            data.userTypeId = 140;
            data.address = data.addressLineOne;
          } else if (data.role === "asp") {
            data.userName = data.axaptaCode;
            data.roleId = 4;
            data.userTypeId = 142;
            data.address = data.addressLineOne;
          }
          //Password Generate
          const saltHash = utils.genPassword(data.code);

          const whereCondition = { code: data.code };
          const existingUser = await User.findOne({ where: whereCondition });

          if (existingUser) {
            await existingUser.update({
              ...data,
              password: saltHash.hash,
              salt: saltHash.salt,
            });
          } else {
            await User.create({
              ...data,
              password: saltHash.hash,
              salt: saltHash.salt,
            });
            newRecordsCreated++;
          }
        })
      );

      return res.status(200).json({
        success: true,
        message: `User data ${newRecordsCreated > 0 ? "created" : "updated"
          } successfully`,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getRegionalManager(req: any, res: any) {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        name: "required|string",
        mobileNumber: "required|string",
      });
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(payload).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });

        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { name, mobileNumber } = payload;
      const trimedName = name.trim();
      const trimedMobileNumber = mobileNumber.trim();
      const regionalManager = await User.findOne({
        where: {
          name: trimedName,
          mobileNumber: trimedMobileNumber,
          roleId: 6, //Service Regional Manager
        },
        paranoid: false,
        attributes: ["id", "name"],
      });
      if (!regionalManager) {
        return res.status(200).json({
          success: false,
          error: "Regional manager not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Regional manager found",
        user: regionalManager,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async updateFcmToken(req: any, res: any) {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        id: "required|integer",
        fcm_token: "required|string",
      });
      const matched = await v.check();
      if (!matched) {
        const errors: any = [];
        Object.keys(payload).forEach((key) => {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        });
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const userExists: any = await User.findOne({
        where: { id: payload.id },
        attributes: ["id", "name"],
        paranoid: false,
      });
      if (!userExists) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      const fcm_token: any = {
        userId: payload.id,
        fcmToken: payload.fcm_token,
      };

      const tokendata = await Fcmtoken.create(fcm_token);

      return res.status(200).json({
        success: true,
        message: "Token created successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getUsersByRole(req: any, res: any) {
    try {
      const roleId = req.body;

      // Set default values if parameters are not provided or are invalid
      const where: any = {
        roleId: roleId.roleid,
      };

      const userIdlist: any = await User.findAll({
        where,
        attributes: ["id"],
        order: ["id"],
      });

      const fetchUserFcmToken = async (
        item: any
      ): Promise<{ userId: any; fcmtoken: any }> => {
        const fcmWhere = {
          userid: item.id,
          fcmToken: {
            [Op.notLike]: "%invalid token%", // Exclude invalid tokens from the list
          },
        };

        try {
          const conditionalFcmTokenQueryOptions: any =
            req.body.getUserRecentFcmToken &&
              req.body.getUserRecentFcmToken == 1
              ? {
                limit: 3,
                order: [["id", "DESC"]],
              }
              : {};

          const userFcmToken: any[] = await Fcmtoken.findAll({
            where: fcmWhere,
            attributes: ["userId", "fcmtoken"],
            // logging: true,
            ...conditionalFcmTokenQueryOptions,
          });

          const userFcmTokenData: any = [];
          if (userFcmToken.length > 0) {
            for (let i = 0; i < userFcmToken.length; i++) {
              const element = userFcmToken[i];
              if (
                element?.dataValues?.userId !== "" &&
                element?.dataValues?.fcmtoken !== ""
              ) {
                userFcmTokenData.push(element.dataValues);
              }
            }
            return userFcmTokenData;
          } else {
            return userFcmTokenData;
          }
        } catch (error) {
          console.error(
            `Error fetching FCM token for user ID ${item.id}:`,
            error
          );
          throw error; // Re-throw the error to be caught later
        }
      };

      const fetchAllUserFcmTokens = async () => {
        let finalData: any[] = [];

        try {
          const results = await Promise.all(
            userIdlist.map((item: any) => fetchUserFcmToken(item))
          );
          // console.log("results", results);
          finalData = results; // Remove any undefined elements
          // console.log("finalData --> ", finalData);

          return res.status(200).json({
            success: true,
            message: "Data fetched successfully",
            data: finalData,
          });
        } catch (error: any) {
          return res.status(500).json({
            success: false,
            error: error.message,
          });
          console.error("Error fetching FCM tokens:", error);
        }
      };

      // Call the function to fetch all user FCM tokens
      fetchAllUserFcmTokens();
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async fetchUsersFcmToken(req: any, res: any) {
    try {
      const userIdList = req.body.id;

      // const userlistToken: any = await Fcmtoken.findAll({
      //   where: {
      //     userId: {
      //       [Op.in]: userIdList,
      //     },
      //   },
      //   attributes: ["userId", "fcmToken"],
      // });

      let userlistToken = [];
      if (
        req.body.getUserRecentFcmToken &&
        req.body.getUserRecentFcmToken == 1
      ) {
        for (const userId of userIdList) {
          const userRecentFcmTokens: any = await Fcmtoken.findAll({
            where: {
              userId: userId,
            },
            attributes: ["userId", "fcmToken"],
            order: [["id", "DESC"]],
            limit: 3,
          });

          if (userRecentFcmTokens.length > 0) {
            for (const userRecentFcmToken of userRecentFcmTokens) {
              userlistToken.push(userRecentFcmToken);
            }
          }
        }
      } else {
        userlistToken = await Fcmtoken.findAll({
          where: {
            userId: {
              [Op.in]: userIdList,
            },
          },
          attributes: ["userId", "fcmToken"],
        });
      }

      if (userlistToken.length == 0) {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }

      return res.status(200).json({
        success: true,
        data: userlistToken,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getUserIdsByRole(req: any, res: any) {
    try {
      const bodyData = req.body;

      // Set default values if parameters are not provided or are invalid
      const where: any = {
        roleId: bodyData.roleid,
      };

      const userIdlist: any = await User.findAll({
        where,
        attributes: ["id"],
        order: ["id"],
      });

      if (userIdlist.length > 0) {
        return res.status(200).json({
          success: true,
          data: userIdlist,
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getUserFCMTokenByCallCenterId(req: any, res: any) {
    try {
      // console.log("getUserFCMTokenByCallCenterId");
      const users: any = await User.findAll({
        where: { callCenterId: req.body.callCenterId, roleId: 16 },
        attributes: ["id"],
      });

      if (users.length) {
        let fcmTokens: any = [];
        let emails: any = [];
        for (let user of users) {
          const fcmToken: any = await Fcmtoken.findOne({
            where: {
              userId: user.id,
            },
            attributes: ["userId", "fcmToken"],
            order: [["createdAt", "DESC"]],
          });
          if (fcmToken && fcmToken.fcmToken) {
            fcmTokens.push({
              fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
              userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
            });
          }
          if (user.email) emails.push(user.email);
        }
        return res.status(200).json({
          success: true,
          data: {
            emails: emails,
            fcmTokens: fcmTokens,
          },
        });
      }

      if (!users.length) {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getUserFCMTokenByRoleId(req: any, res: any) {
    try {
      // console.log("getUserFCMTokenByRoleId");
      const user: any = await User.findOne({
        where: { roleId: req.body.roleId },
        attributes: ["id"],
      });

      if (user) {
        const fcmToken: any = await Fcmtoken.findOne({
          where: {
            userId: user.id,
          },
          attributes: ["userId", "fcmToken"],
          order: [["createdAt", "DESC"]],
        });
        if (fcmToken) {
          return res.status(200).json({
            success: true,
            data: {
              email: user.email,
              fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
              userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
            },
          });
        }
        return res.status(200).json({
          success: false,
          error: "No Token found",
        });
      }

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getTLFCMTokenByAgentId(req: any, res: any) {
    try {
      // console.log("getTLFCMTokenByAgentId", req.body.agentId);
      const user: any = await User.findOne({
        where: { id: req.body.agentId },
        attributes: ["id", "tlId"],
      });

      if (user) {
        const tl: any = await User.findOne({
          where: { id: user.tlId },
          attributes: ["id", "email"],
        });
        if (tl) {
          const fcmToken: any = await Fcmtoken.findOne({
            where: {
              userId: user.tlId,
            },
            attributes: ["userId", "fcmToken"],
            order: [["createdAt", "DESC"]],
          });
          return res.status(200).json({
            success: true,
            data: {
              email: tl.email,
              fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
              userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
            },
          });
        } else {
          return res.status(200).json({
            success: false,
            error: "No user found",
          });
        }
      } else {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getFCMTokenById(req: any, res: any) {
    try {
      // console.log("getFCMTokenById");
      const user: any = await User.findOne({
        where: { id: req.body.id }, // it can be agentId or rmId from Case
        attributes: ["id"],
      });

      if (user) {
        const fcmToken: any = await Fcmtoken.findOne({
          where: {
            userId: user.id,
          },
          attributes: ["userId", "fcmToken"],
          order: [["createdAt", "DESC"]],
        });
        return res.status(200).json({
          success: true,
          data: {
            email: user.email,
            fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
            userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
          },
        });
      }

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getSMEFCMTokenByAgentId(req: any, res: any) {
    try {
      // console.log("getSMEFCMTokenByAgentId", req.body.agentId);
      const user: any = await User.findOne({
        where: { id: req.body.agentId },
        attributes: ["id", "smeUserId"],
      });

      if (user && user.smeUserId) {
        const sme: any = await User.findOne({
          where: { id: user.smeUserId },
          attributes: ["id", "email"],
        });
        if (sme) {
          const fcmToken: any = await Fcmtoken.findOne({
            where: {
              userId: user.smeUserId,
            },
            attributes: ["userId", "fcmToken"],
            order: [["createdAt", "DESC"]],
          });
          return res.status(200).json({
            success: true,
            data: {
              email: sme.email,
              fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
              userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
            },
          });
        } else {
          return res.status(200).json({
            success: false,
            error: "No user found",
          });
        }
      } else {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async getFCMTokenByAgentName(req: any, res: any) {
    try {
      // console.log("getFCMTokenByAgentName", req.body.agentName);
      const user: any = await User.findOne({
        where: { userName: req.body.agentName },
        attributes: ["id"],
      });

      if (user && user.id) {
        const fcmToken: any = await Fcmtoken.findOne({
          where: {
            userId: user.id,
          },
          attributes: ["userId", "fcmToken"],
          order: [["createdAt", "DESC"]],
        });
        return res.status(200).json({
          success: true,
          data: {
            fcmToken: fcmToken && fcmToken.fcmToken ? fcmToken.fcmToken : "",
            userId: fcmToken && fcmToken.userId ? fcmToken.userId : "",
          },
        });
      } else {
        return res.status(200).json({
          success: false,
          error: "No user found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async removeInvalidFCMToken(req: any, res: any) {
    try {
      const payload = req.body;
      if (payload.fcmToken) {
        await Fcmtoken.destroy({
          where: {
            fcmToken: payload.fcmToken,
          },
        });
        return res.status(200).json({
          success: true,
          message: "FCM token deleted successfully",
        });
      } else {
        return res.status(200).json({
          success: false,
          error: "No FCM Token found",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async attendanceStartShift(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const v = {
        userId: "required|numeric",
        roleId: "required|numeric",
        shiftId: "required|numeric",
        shiftInSeconds: "string",
        shiftStartTime: "numeric",
        maximumShiftHourInSeconds: "string",
        vehicleId: "numeric",
        aspId: "numeric",
        entityId: "required|numeric",
        routeOrigin: "string",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const [user, userRole]: any = await Promise.all([
        User.findOne({
          where: { id: payload.userId },
          attributes: ["id", "name"],
        }),
        Role.findOne({
          where: { id: payload.roleId },
          attributes: ["id", "name"],
        }),
      ]);
      if (!user) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      if (!userRole) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User role not found",
        });
      }

      let shiftStartDateTime = null;
      let shiftEndDateTime = null;
      let balanceShiftDuration = null;
      let vehicleId = null;
      let aspId = null;
      let inShift = 0;
      let isShiftInHold = 0;
      let isShiftEnded = 0;

      //OTHER THAN WEEKLY OFF
      if (payload.shiftId != 1) {
        if (!payload.shiftStartTime) {
          await transaction.rollback();
          return res.status(200).json({
            success: false,
            error: "Shift start time is required",
          });
        }

        if (!payload.shiftInSeconds) {
          await transaction.rollback();
          return res.status(200).json({
            success: false,
            error: "Shift in seconds are required",
          });
        }

        // CONVERT MILLISECONDS TO DATE TIME (SINCE shiftStartTime value is in milliseconds)
        shiftStartDateTime = moment
          .tz(Number(payload.shiftStartTime), "Asia/Kolkata")
          .toDate();
        // ADD SELECTED SHIFT WITH START DATE TIME
        shiftEndDateTime = moment
          .tz(shiftStartDateTime, "Asia/Kolkata")
          .add(payload.shiftInSeconds, "seconds")
          .toDate();

        // MAX SHIFT HOURS - SELECTED SHIFT HOURS
        balanceShiftDuration =
          +payload.maximumShiftHourInSeconds - +payload.shiftInSeconds;
        vehicleId = payload.vehicleId;
        aspId = payload.aspId;

        const currentDateTimeWithSeconds = moment().tz("Asia/Kolkata").toDate();

        //IF SHIFT START DATE TIME > CURRENT DATE TIME
        if (shiftStartDateTime > currentDateTimeWithSeconds) {
          inShift = 0; //NOT IN SHIFT
          isShiftInHold = 1; // IN HOLD
        } else {
          // IF SHIFT START DATE TIME <= CURRENT DATE TIME
          inShift = 1; //IN SHIFT
          isShiftInHold = 0; //NOT IN HOLD
        }

        //IF SHIFT IS ENDED
        if (currentDateTimeWithSeconds >= shiftEndDateTime) {
          isShiftEnded = 1;
        }
      }

      const attendanceLog = await AttendanceLog.create(
        {
          userId: payload.userId,
          shiftId: payload.shiftId,
          shiftStartDateTime: shiftStartDateTime,
          vehicleId: vehicleId,
          aspId: aspId,
          isShiftInHold: isShiftInHold,
          balanceShiftDuration: balanceShiftDuration,
          totalShiftDuration: payload.shiftInSeconds
            ? payload.shiftInSeconds
            : null,
          shiftEndDateTime: shiftEndDateTime,
        },
        { transaction }
      );

      const promiseArray: any = [];

      //USER SELFIE
      if (payload.file) {
        promiseArray.push(
          Attachment.create(
            {
              attachmentTypeId: 604, //User Attendance Selfie Image
              attachmentOfId: 103, //User
              entityId: attendanceLog.dataValues.id,
              fileName: payload.file.filename,
              originalName: payload.file.originalname,
            },
            { transaction }
          )
        );
      }

      promiseArray.push(
        User.update(
          {
            inShift: inShift,
          },
          {
            where: {
              id: user.dataValues.id,
            },
            transaction,
          }
        )
      );

      //OTHER THAN WEEKLY OFF
      if (payload.shiftId != 1) {
        promiseArray.push(
          AttendanceVehicleLog.create(
            {
              attendanceLogId: attendanceLog.dataValues.id,
              vehicleId: payload.vehicleId,
              aspId: payload.aspId,
            },
            { transaction }
          )
        );
      }

      //SAVE
      await Promise.all(promiseArray);

      //OTHER THAN WEEKLY OFF
      if (payload.shiftId != 1) {
        const updateVehicleResponse = await axios.post(
          `${masterService}/${endpointMaster.attendanceUpdateVehicle}`,
          {
            roleId: payload.roleId,
            entityId: payload.entityId,
            vehicleId: payload.vehicleId,
            aspId: payload.aspId,
            isShiftEnded: isShiftEnded,
            routeOrigin: payload.routeOrigin,
          }
        );
        if (!updateVehicleResponse.data.success) {
          await transaction.rollback();
          return res.status(200).json(updateVehicleResponse.data);
        }
      }

      //IF SHIFT IS ALREADY ENDED
      let message = "Shift saved successfully";
      if (isShiftEnded == 1) {
        const shiftEndPayload = {
          attendanceLogId: attendanceLog.dataValues.id,
          shiftEndTime: moment
            .tz(shiftEndDateTime, "Asia/Kolkata")
            .valueOf()
            .toString(),
          reason:
            "The shift time has been exceeded, so the system has automatically ended the shift.",
        };
        const shiftEndHandlerResponse = await attendanceEndShiftHandler(
          shiftEndPayload,
          transaction
        );
        if (!shiftEndHandlerResponse.success) {
          await transaction.rollback();
          return res.status(200).json(shiftEndHandlerResponse);
        }
        // message =
        // "Shift saved successfully, but the system automatically ended it due to time exceeding.";
      }
      await transaction.commit();

      utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
      return res.status(200).json({
        success: true,
        message: message,
        attendanceLogId: attendanceLog.dataValues.id,
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceVehicleChange(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const v = {
        attendanceLogId: "required|numeric",
        vehicleId: "required|numeric",
        reason: "string",
        aspId: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const attendanceLog = await AttendanceLog.findOne({
        where: { id: payload.attendanceLogId },
        attributes: ["id", "userId", "aspId", "actualShiftEndDateTime"],
      });
      if (!attendanceLog) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Attendance log not found",
        });
      }

      if (attendanceLog.dataValues.actualShiftEndDateTime) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Shift has already ended.",
        });
      }

      const user = await User.findOne({
        where: { id: attendanceLog.dataValues.userId },
        attributes: ["id", "entityId", "roleId"],
      });
      if (!user) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      if (!user.dataValues.roleId) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User role not found",
        });
      }

      // CHECK EXISTING ASP's CASE IS IN PROGRESS OR IN APPROVAL PROCESS, IF IN DO NOT ALLOW TO CHANGE VEHICLE
      const validateCaseDataResponse = await axios.post(
        `${caseServiceUrl}/${caseServiceEndpoint.attendance.validateAttendanceVehicleChange}`,
        {
          aspId: attendanceLog.dataValues.aspId,
          aspMechanicId: user.dataValues.entityId,
        }
      );
      if (!validateCaseDataResponse.data.success) {
        await transaction.rollback();
        return res.status(200).json(validateCaseDataResponse.data);
      }

      await Promise.all([
        AttendanceLog.update(
          {
            vehicleId: payload.vehicleId,
            aspId: payload.aspId,
          },
          {
            where: {
              id: attendanceLog.dataValues.id,
            },
            transaction,
          }
        ),
        AttendanceVehicleLog.create(
          {
            attendanceLogId: attendanceLog.dataValues.id,
            vehicleId: payload.vehicleId,
            aspId: payload.aspId,
            reason: payload.reason,
          },
          { transaction }
        ),
      ]);

      //MAP OWN PATROL VEHICLE
      const updateVehicleResponse = await axios.post(
        `${masterService}/${endpointMaster.attendanceUpdateVehicle}`,
        {
          roleId: user.dataValues.roleId,
          entityId: user.dataValues.entityId,
          vehicleId: payload.vehicleId,
          aspId: payload.aspId,
          isShiftEnded: 0,
        }
      );
      if (!updateVehicleResponse.data.success) {
        await transaction.rollback();
        return res.status(200).json(updateVehicleResponse.data);
      }

      await transaction.commit();

      utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
      return res.status(200).json({
        success: true,
        message: "Vehicle updated successfully",
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceExtendShift(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const v = {
        attendanceLogId: "required|numeric",
        extendTimeInSeconds: "required|string",
        reason: "string",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const attendanceLog: any = await AttendanceLog.findOne({
        where: { id: payload.attendanceLogId },
        attributes: [
          "id",
          "userId",
          "balanceShiftDuration",
          "shiftEndDateTime",
          "totalShiftDuration",
          "actualShiftEndDateTime",
        ],
      });
      if (!attendanceLog) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Attendance log not found",
        });
      }

      const user: any = await User.findOne({
        where: { id: attendanceLog.dataValues.userId },
        attributes: ["id", "roleId"],
      });
      if (!user) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      if (!user.dataValues.roleId) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User role not found",
        });
      }

      if (attendanceLog.dataValues.actualShiftEndDateTime) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Shift has already ended.",
        });
      }

      if (!attendanceLog.dataValues.balanceShiftDuration) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Extend shift limit has already crossed",
        });
      }

      if (
        parseFloat(payload.extendTimeInSeconds) >
        parseFloat(attendanceLog.dataValues.balanceShiftDuration)
      ) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Extend shift limit has exceeded",
        });
      }

      let balanceShiftDuration = null;
      if (attendanceLog.dataValues.balanceShiftDuration > 0) {
        balanceShiftDuration = Math.abs(
          +attendanceLog.dataValues.balanceShiftDuration -
          +payload.extendTimeInSeconds
        );
      }

      const totalShiftDuration =
        +attendanceLog.dataValues.totalShiftDuration +
        +payload.extendTimeInSeconds;

      const shiftEndDateTime = moment
        .tz(attendanceLog.dataValues.shiftEndDateTime, "Asia/Kolkata")
        .add(+payload.extendTimeInSeconds, "seconds")
        .toDate();

      await Promise.all([
        AttendanceLog.update(
          {
            balanceShiftDuration: balanceShiftDuration,
            totalShiftDuration: totalShiftDuration,
            shiftEndDateTime: shiftEndDateTime,
            isShiftEndReminderSent: 0,
          },
          {
            where: {
              id: attendanceLog.dataValues.id,
            },
            transaction,
          }
        ),
        AttendanceExtendLog.create(
          {
            attendanceLogId: attendanceLog.dataValues.id,
            duration: payload.extendTimeInSeconds,
            reason: payload.reason ? payload.reason : null,
          },
          { transaction }
        ),
      ]);

      await transaction.commit();

      utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
      return res.status(200).json({
        success: true,
        message: "Shift extended successfully",
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceEndShift(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const shiftEndHandlerResponse = await attendanceEndShiftHandler(
        payload,
        transaction
      );
      if (!shiftEndHandlerResponse.success) {
        await transaction.rollback();
        return res.status(200).json(shiftEndHandlerResponse);
      }

      await transaction.commit();

      utils.createReportSyncTableRecord("attendanceReportDetails", [payload.attendanceLogId]);
      return res.status(200).json({
        success: true,
        message: "Shift ended successfully",
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async checkAttendanceShiftStatus(req: any, res: any) {
    try {
      const payload = req.body;
      const v = {
        userId: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      // console.log(payload);

      const user: any = await User.findOne({
        where: { id: payload.userId },
        attributes: ["id", "inShift", "roleId", "userTypeId"],
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      // Check if user is ASP Mechanic (roleId 5 or userTypeId 143)
      if (user.dataValues.roleId !== 5 && user.dataValues.userTypeId !== 143) {
        return res.status(200).json({
          success: false,
          error: "User is not an ASP Mechanic",
        });
      }

      // Check if user is in shift
      if (!user.dataValues.inShift) {
        return res.status(200).json({
          success: true,
          message: "User is not in shift",
          inShift: false,
        });
      }

      // Find the active attendance log (shift not ended)
      const attendanceLog: any = await AttendanceLog.findOne({
        where: {
          userId: payload.userId,
          actualShiftEndDateTime: {
            [Op.is]: null, // Shift has not ended
          },
        },
        attributes: ["id", "shiftId", "shiftStartDateTime", "shiftEndDateTime"],
        order: [["id", "DESC"]],
      });

      if (!attendanceLog) {
        return res.status(200).json({
          success: true,
          message: "No active attendance log found",
          inShift: false,
        });
      }

      return res.status(200).json({
        success: true,
        message: "User is in shift",
        inShift: true,
        attendanceLogId: attendanceLog.dataValues.id,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async checkOwnPatrolVehicleActiveShift(req: any, res: any) {
    try {
      const payload = req.body;
      const v = {
        vehicleId: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      // Find the active attendance log for the vehicle (shift not ended)
      const attendanceLog: any = await AttendanceLog.findOne({
        where: {
          vehicleId: payload.vehicleId,
          shiftId: {
            [Op.ne]: 1, //NOT WEEKLY OFF
          },
          actualShiftEndDateTime: {
            [Op.is]: null, // Shift has not ended
          },
        },
        attributes: ["id", "shiftId", "shiftStartDateTime", "shiftEndDateTime", "userId"],
        include: [
          {
            model: User,
            as: "user",
            required: true,
            attributes: ["id", "roleId"],
            where: {
              roleId: 5, //ASP MECHANIC
            },
          },
        ],
        order: [["id", "DESC"]],
      });

      if (!attendanceLog) {
        return res.status(200).json({
          success: true,
          hasActiveShift: false,
          attendanceLogId: null,
        });
      }

      return res.status(200).json({
        success: true,
        hasActiveShift: true,
        attendanceLogId: attendanceLog.dataValues.id,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceAutoEndShift(req: any, res: any) {
    try {
      // Fetch Attendance Logs with the updated condition
      const attendanceLogs: any = await AttendanceLog.findAll({
        attributes: [
          "id",
          "shiftId",
          "vehicleId",
          "userId",
          "balanceShiftDuration",
          "shiftStartDateTime",
          "shiftEndDateTime",
        ],
        where: {
          shiftId: {
            [Op.ne]: 1, //NOT WEEKLY OFF
          },
          actualShiftEndDateTime: {
            [Op.is]: null,
          },
          shiftEndDateTime: {
            // shiftEndDateTime <= currentDateTime
            [Op.lte]: moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss"),
          },
        },
        include: [
          {
            model: User,
            as: "user",
            required: true,
            attributes: ["id", "entityId", "roleId"],
          },
        ],
      });

      if (attendanceLogs.length > 0) {
        //GET ASP MECHANIC AND ITS SHIFT ATTENDANCE LOGS
        const normalShiftAspMechanics = attendanceLogs
          // .filter((log1: any) => log1.user.roleId == 5 && log1.shiftId != 7)
          .filter(
            (log1: any) =>
              log1.user.roleId == 5 &&
              log1.shiftId != 7 &&
              log1.balanceShiftDuration > 0
          )
          // .filter((log1: any) => log1.user.roleId == 5)
          .map((aspMechanicAttendanceLog: any) => ({
            attendanceLogId: aspMechanicAttendanceLog.id,
            aspMechanicId: aspMechanicAttendanceLog.user.entityId,
          }));

        //GET OWN PATROL VEHICLE HELPER AND ITS SHIFT ATTENDANCE LOGS
        const normalShiftOwnPatrolVehicleHelpers = attendanceLogs
          // .filter((log2: any) => log2.user.roleId == 9 && log2.shiftId != 7)
          .filter(
            (log2: any) =>
              log2.user.roleId == 9 &&
              log2.shiftId != 7 &&
              log2.balanceShiftDuration > 0
          )
          // .filter((log2: any) => log2.user.roleId == 9)
          .map((ownPatrolVehicleHelperAttendanceLog: any) => ({
            attendanceLogId: ownPatrolVehicleHelperAttendanceLog.id,
            vehicleId: ownPatrolVehicleHelperAttendanceLog.vehicleId,
          }));

        //CHECK IF NORMAL SHIFT ASP MECHANICS , OWN PATROL HELPERS HAVE INPROGRESS CASES, IF YES IGNORE ELSE PROCEED.
        let inProgressAttendanceLogIds: any = [];
        if (
          normalShiftAspMechanics.length > 0 ||
          normalShiftOwnPatrolVehicleHelpers.length > 0
        ) {
          const getInprogressAttendanceResponse = await axios.post(
            `${caseServiceUrl}/${caseServiceEndpoint.attendance.getInprogress}`,
            {
              normalShiftAspMechanics: normalShiftAspMechanics,
              normalShiftOwnPatrolVehicleHelpers:
                normalShiftOwnPatrolVehicleHelpers,
            }
          );
          if (!getInprogressAttendanceResponse.data.success) {
            return res.status(200).json(getInprogressAttendanceResponse.data);
          }

          inProgressAttendanceLogIds =
            getInprogressAttendanceResponse.data.data;
        }

        let filteredAttendanceLogs = [];
        //IF INPROGRESS ATTENDANCE LOG EXISTS THEN IGNORE IT
        if (inProgressAttendanceLogIds.length > 0) {
          filteredAttendanceLogs = attendanceLogs.filter(
            (log3: any) => !inProgressAttendanceLogIds.includes(log3.id)
          );
        } else {
          filteredAttendanceLogs = attendanceLogs;
        }

        const notificationDetails = [];
        const aspMechanicIds = [];
        const ownPatrolVehicleHelperIds = [];
        const vehicleIds = [];

        for (const attendanceLog of filteredAttendanceLogs) {
          const userFcmTokens: any = await Fcmtoken.findAll({
            where: {
              userId: attendanceLog.dataValues.userId,
            },
            attributes: ["id", "userId", "fcmToken"],
            order: [["id", "DESC"]],
            limit: 3,
          });

          const updates: any = {
            actualShiftEndDateTime: new Date(),
            actualShiftEndReason:
              "The shift time has exceeded, so the system has automatically ended.",
          };

          await Promise.all([
            AttendanceLog.update(updates, {
              where: {
                id: attendanceLog.dataValues.id,
              },
            }),
            User.update(
              {
                inShift: 0,
              },
              {
                where: {
                  id: attendanceLog.dataValues.userId,
                },
              }
            ),
          ]);

          //ASP MECHANIC
          if (attendanceLog.user.roleId == 5) {
            aspMechanicIds.push(attendanceLog.user.entityId);
            // Collect vehicleId to null lastLocationAttendanceLogId
            if (attendanceLog.dataValues.vehicleId) {
              vehicleIds.push(attendanceLog.dataValues.vehicleId);
            }
          } else if (attendanceLog.user.roleId == 9) {
            //OWN PATROL VEHICLE HELPERS
            ownPatrolVehicleHelperIds.push(attendanceLog.user.entityId);
          }

          for (const userFcmToken of userFcmTokens) {
            notificationDetails.push({
              title: "Shift Ended",
              body: "Your shift has been ended",
              to: userFcmToken.fcmToken,
              userId: userFcmToken.userId,
            });
          }

          utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
        }

        //REMOVE ASP MECHANIC AND OWN PATROL VEHICLE  HELPER VEHICLE
        if (aspMechanicIds.length > 0 || ownPatrolVehicleHelperIds.length > 0) {
          const removeVehicleRequests: any = {};
          removeVehicleRequests.aspMechanicIds = aspMechanicIds;
          removeVehicleRequests.ownPatrolVehicleHelperIds =
            ownPatrolVehicleHelperIds;
          // Pass vehicleIds to null lastLocationAttendanceLogId for ASP mechanics
          if (vehicleIds.length > 0) {
            removeVehicleRequests.vehicleIds = [...new Set(vehicleIds)]; // Remove duplicates
          }
          const removeVehicleResponse = await axios.post(
            `${masterService}/${endpointMaster.attendanceRemoveVehicle}`,
            removeVehicleRequests
          );
          if (!removeVehicleResponse.data.success) {
            return removeVehicleResponse.data;
          }
        }

        if (notificationDetails.length > 0) {
          axios.post(
            `${caseServiceUrl}/${caseServiceEndpoint.attendance.processNotification}`,
            {
              notificationDetails: notificationDetails,
            }
          );
        }
      }

      return res.status(200).json({
        success: true,
        message: "The shift ended successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceAutoStartShift(req: any, res: any) {
    try {
      const attendanceLogs: any = await AttendanceLog.findAll({
        attributes: [
          "id",
          "userId",
          "shiftStartDateTime",
          "shiftEndDateTime",
          "aspId",
        ],
        where: {
          shiftId: {
            [Op.ne]: 1, //NOT WEEKLY OFF
          },
          isShiftInHold: 1,
          shiftStartDateTime: {
            [Op.lte]: moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss"), // Less than or equal to the current date
          },
        },
      });

      const notificationDetails: any = [];
      for (const attendanceLog of attendanceLogs) {
        const userFcmTokens: any = await Fcmtoken.findAll({
          where: {
            userId: attendanceLog.dataValues.userId,
          },
          attributes: ["id", "userId", "fcmToken"],
          order: [["id", "DESC"]],
          limit: 3,
        });

        for (const userFcmToken of userFcmTokens) {
          notificationDetails.push({
            title: "Shift Started",
            body: "Your shift has been started",
            to: userFcmToken.fcmToken,
            userId: userFcmToken.userId,
          });
        }

        await Promise.all([
          AttendanceLog.update(
            {
              isShiftInHold: 0,
            },
            {
              where: {
                id: attendanceLog.dataValues.id,
              },
            }
          ),
          User.update(
            {
              inShift: 1,
            },
            {
              where: {
                id: attendanceLog.dataValues.userId,
              },
            }
          ),
        ]);

        utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
      }

      if (notificationDetails.length > 0) {
        axios.post(
          `${caseServiceUrl}/${caseServiceEndpoint.attendance.processNotification}`,
          {
            notificationDetails: notificationDetails,
          }
        );
      }

      return res.status(200).json({
        success: true,
        message: "The shift started successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceShiftEndReminder(req: any, res: any) {
    try {
      // Shift End Reminder Timing
      const configResponse: any = await axios.get(
        `${masterService}/${endpointMaster.configs.getById}?id=852`
      );
      if (!configResponse.data.success) {
        return res.status(200).json(configResponse.data);
      }

      //GET ATTENDANCE LOGS THAT GOING TO END SHIFT
      const attendanceLogs: any = await AttendanceLog.findAll({
        attributes: ["id", "userId", "shiftEndDateTime"],
        where: {
          shiftId: {
            [Op.ne]: 1, //NOT WEEKLY OFF
          },
          actualShiftEndDateTime: {
            [Op.is]: null,
          },
          isShiftEndReminderSent: 0,
          shiftEndDateTime: {
            [Op.lte]: moment()
              .tz("Asia/Kolkata")
              .add(+configResponse.data.data.name, "seconds")
              .format("YYYY-MM-DD HH:mm:ss"), // SHIFT END DATE TIME <= REMINDER TIMING ADDED CURRENT DATE TIME
          },
        },
      });

      const notificationDetails: any = [];
      for (const attendanceLog of attendanceLogs) {
        const userFcmTokens: any = await Fcmtoken.findAll({
          where: {
            userId: attendanceLog.dataValues.userId,
          },
          attributes: ["id", "userId", "fcmToken"],
          order: [["id", "DESC"]],
          limit: 3,
        });

        for (const userFcmToken of userFcmTokens) {
          notificationDetails.push({
            title: "Shift End Reminder",
            body: `Your shift is going to end at ${moment
              .tz(attendanceLog.dataValues.shiftEndDateTime, "Asia/Kolkata")
              .format("DD/MM/YYYY h:mm A")}.`,
            to: userFcmToken.fcmToken,
            userId: userFcmToken.userId,
          });
        }

        await AttendanceLog.update(
          {
            isShiftEndReminderSent: 1,
          },
          {
            where: {
              id: attendanceLog.dataValues.id,
            },
          }
        );

        utils.createReportSyncTableRecord("attendanceReportDetails", [attendanceLog.dataValues.id]);
      }

      if (notificationDetails.length > 0) {
        axios.post(
          `${caseServiceUrl}/${caseServiceEndpoint.attendance.processNotification}`,
          {
            notificationDetails: notificationDetails,
          }
        );
      }

      return res.status(200).json({
        success: true,
        message: "Shift end reminder sent successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async updateUserStatus(req: any, res: any) {
    try {
      const payload = req.body;
      if (payload.userId) {
        const user = await User.findOne({
          where: {
            id: payload.userId,
          },
        });

        if (!user) {
          return res.status(200).json({
            success: false,
            error: "User Not Found",
          });
        }
        const userStatusMode = payload.userStatusMode
          ? payload.userStatusMode
          : 0;

        // Get previous status to detect status change
        const previousUserLogin = await UserLogins.findOne({
          where: {
            userId: payload.userId,
          },
        });

        const previousStatus = previousUserLogin?.dataValues?.userStatus || null;
        const newStatus = payload.status;

        // Track break/lunch periods
        const today = moment.tz("Asia/Kolkata").format("YYYY-MM-DD");
        const currentDateTime = moment.tz("Asia/Kolkata").toDate();

        // Check if status changed TO Break (1058) or Lunch (1060)
        if ((newStatus === 1058 || newStatus === 1060) && previousStatus != newStatus) {
          // Calculate total duration already used today for this status
          const existingLogs = await UserBreakLogs.findAll({
            where: {
              userId: payload.userId,
              date: today,
              userStatus: newStatus,
              endDateTime: {
                [Op.ne]: null,
              },
            },
            attributes: ["duration"],
          });

          // Sum all completed durations (duration is stored as TEXT, so parse it)
          let totalUsedDuration = 0;
          for (const log of existingLogs) {
            const durationValue = log.dataValues.duration;
            if (durationValue) {
              const parsedDuration = parseInt(durationValue);
              if (!isNaN(parsedDuration)) {
                totalUsedDuration += parsedDuration;
              }
            }
          }

          // Check if there's an ongoing break/lunch and calculate its duration so far
          const ongoingLog = await UserBreakLogs.findOne({
            where: {
              userId: payload.userId,
              date: today,
              userStatus: newStatus,
              endDateTime: {
                [Op.is]: null,
              },
            },
            order: [["startDateTime", "DESC"]],
          });

          if (ongoingLog) {
            const ongoingStartTime = moment.tz(ongoingLog.dataValues.startDateTime, "Asia/Kolkata");
            const ongoingDuration = moment.tz(currentDateTime, "Asia/Kolkata").diff(ongoingStartTime, "seconds");
            totalUsedDuration += ongoingDuration;
          }

          // Daily limits: Break = 20 mins (1200 seconds), Lunch = 40 mins (2400 seconds)
          const maxDailyDuration = newStatus === 1058 ? parseInt(process.env.BREAK_SECONDS as string) : parseInt(process.env.MEAL_BREAK_SECONDS as string);

          // If total used >= daily limit, prevent starting new break/lunch
          if (totalUsedDuration >= maxDailyDuration) {
            return res.status(200).json({
              success: false,
              error: newStatus === 1058
                ? "Maximum break time for today has been reached"
                : "Maximum meal break time for today has been reached",
            });
          }

          // If total used < daily limit, allow starting and create the log entry
          await UserBreakLogs.create({
            userId: payload.userId,
            date: today,
            userStatus: newStatus,
            startDateTime: currentDateTime,
          });
        }

        // Check if status changed FROM Break (1058) or Lunch (1060)
        if ((previousStatus === 1058 || previousStatus === 1060) && previousStatus != newStatus) {
          // Find the most recent break/lunch log with null endDateTime
          const recentLog = await UserBreakLogs.findOne({
            where: {
              userId: payload.userId,
              date: today,
              userStatus: previousStatus,
              endDateTime: {
                [Op.is]: null,
              },
            },
            order: [["startDateTime", "DESC"]],
          });

          if (recentLog) {
            const startDateTime = moment.tz(recentLog.dataValues.startDateTime, "Asia/Kolkata");
            const endDateTime = moment.tz(currentDateTime, "Asia/Kolkata");

            // Calculate and store actual duration (no capping)
            const duration = endDateTime.diff(startDateTime, "seconds");

            // Update break/lunch log with end time and actual duration
            await UserBreakLogs.update(
              {
                endDateTime: currentDateTime,
                duration: duration.toString(),
              },
              {
                where: {
                  id: recentLog.dataValues.id,
                },
              }
            );
          }
        }

        await UserLogins.update(
          { userStatus: payload.status, userStatusMode: userStatusMode },
          {
            where: {
              userId: payload.userId,
            },
          }
        );

        return res.status(200).json({
          success: true,
          message: "User Status Updated Successfully",
        });
      } else {
        return res.status(200).json({
          success: false,
          error: "User ID is required",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async updateUserLogin(req: any, res: any) {
    try {
      const payload = req.body;
      if (payload.userId) {
        const [user, userLogin]: any = await Promise.all([
          User.findOne({
            where: {
              id: payload.userId,
            },
          }),
          UserLogins.findOne({
            where: {
              userId: payload.userId,
            },
          }),
        ]);

        if (!user) {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }

        if (!userLogin) {
          return res.status(200).json({
            success: false,
            error: "User login not found",
          });
        }

        let updateDetails: any = {};
        if (payload.shiftType) {
          updateDetails.shiftType = payload.shiftType;
        }
        if (payload.loggedOutAt) {
          updateDetails.loggedOutAt = payload.loggedOutAt;
        }
        if (payload.userStatus) {
          updateDetails.userStatus = payload.userStatus;
        }
        if (payload.lastAllocatedCaseTime) {
          updateDetails.prevCaseAllocatedTime = userLogin.dataValues
            .prevCaseAllocatedTime
            ? userLogin.dataValues.lastAllocatedCaseTime
            : new Date(); // prevCaseAllocatedTime IS NULL THEN CURRENT DATETIME OTHERWISE EXISTING lastAllocatedCaseTime
          updateDetails.lastAllocatedCaseTime = new Date();
        }
        if (payload.nullLastAllocatedCaseTime) {
          updateDetails.lastAllocatedCaseTime =
            userLogin.dataValues.prevCaseAllocatedTime || null; // prevCaseAllocatedTime IS NULL THEN NULL OTHERWISE EXISTING prevCaseAllocatedTime
        }

        if (payload.successCasesCount)
          await userLoginCountUpdate(
            "successCasesCount",
            payload.userId,
            payload.successCasesCount
          );
        if (payload.assignedCasesCount)
          await userLoginCountUpdate(
            "assignedCasesCount",
            payload.userId,
            payload.assignedCasesCount
          );
        if (payload.cancelledCaseCount)
          await userLoginCountUpdate(
            "cancelledCaseCount",
            payload.userId,
            payload.cancelledCaseCount
          );
        if (payload.pendingCaseCount)
          await userLoginCountUpdate(
            "pendingCaseCount",
            payload.userId,
            payload.pendingCaseCount
          );

        await UserLogins.update(
          {
            ...updateDetails,
          },
          {
            where: {
              userId: payload.userId,
            },
          }
        );

        return res.status(200).json({
          success: true,
          message: "User Login Updated Successfully",
        });
      } else {
        return res.status(200).json({
          success: false,
          error: "User ID is required",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  //CALENDER AGAINST COCO TECHNICIAN
  public async attendanceTechnicianCalendar(req: any, res: any) {
    try {
      const payload = req.body;
      const v = {
        userId: "required|numeric",
        month: "required|numeric",
        year: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const data = await generateAttendanceReport(
        payload.userId,
        payload.month,
        payload.year
      );

      return res.status(200).json({
        success: true,
        data: data,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async attendanceAllTechniciansCalendar(req: any, res: any) {
    try {
      const payload = req.body;
      const v = {
        technicianIds: "required|array",
        "technicianIds.*": "required",
        month: "required|numeric",
        year: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(payload, v);
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const users: any = await User.findAll({
        attributes: ["id", "code", "name"],
        where: {
          userTypeId: 143, // ASP MECHANIC
          entityId: {
            [Op.in]: payload.technicianIds,
          },
        },
      });

      const technicianAttendances = [];
      for (const user of users) {
        const attendanceResponse = await generateAttendanceReport(
          user.id,
          payload.month,
          payload.year
        );

        technicianAttendances.push({
          id: user.id,
          code: user.code,
          name: user.name,
          ...attendanceResponse,
        });
      }

      return res.status(200).json({
        success: true,
        data: technicianAttendances,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async rsaAspOverAllMapViewLoginDetail(req: any, res: any) {
    try {
      const payload = req.body;
      const aspIds = [...new Set(payload.asps.map((asp: any) => asp.id))];
      const users: any = await User.findAll({
        attributes: [
          "id",
          "entityId",
          "inShift",
          "lastLoginDateTime",
          "lastLogoutDateTime",
        ],
        where: {
          entityId: { [Op.in]: aspIds },
          userTypeId: 142, //ASP
        },
        paranoid: false,
      });

      for (const asp of payload.asps) {
        let loginStatus = 0;

        //THIRD PARTY ASPS
        if (!asp.isOwnPatrol) {
          const user = users.find(
            (userRecord: any) => userRecord.entityId === asp.id
          );
          if (user) {
            if (
              !user.lastLoginDateTime ||
              (user.lastLoginDateTime && user.lastLogoutDateTime)
            ) {
              loginStatus = 0; //LOGGED OUT
            } else if (user.lastLoginDateTime && !user.lastLogoutDateTime) {
              loginStatus = 1; //LOGGED IN
            }
          }
        } else {
          //COCO ASPS
          const attendanceWhere: any = {
            aspId: asp.id,
            shiftId: { [Op.ne]: 1 }, //Not Weekly Off
          };

          // If startDate is provided, use start and end of that day, ignoring endDate (even if also provided)
          let startDate, endDate;
          if (payload.startDate) {
            startDate = moment.tz(payload.startDate, "Asia/Kolkata").startOf("day").format("YYYY-MM-DD HH:mm:ss");
            endDate = moment.tz(payload.startDate, "Asia/Kolkata").endOf("day").format("YYYY-MM-DD HH:mm:ss");
          } else {
            startDate = moment.tz("Asia/Kolkata").startOf("day").format("YYYY-MM-DD HH:mm:ss");
            endDate = moment.tz("Asia/Kolkata").endOf("day").format("YYYY-MM-DD HH:mm:ss");
          }

          attendanceWhere.createdAt = {
            [Op.between]: [startDate, endDate],
          };

          const attendanceLog: any = await AttendanceLog.findOne({
            attributes: ["id"],
            where: attendanceWhere,
            include: {
              model: User,
              as: "user",
              required: true,
              attributes: ["id"],
              where: {
                inShift: 1,
              },
            },
            order: [["id", "DESC"]],
          });

          if (!attendanceLog) {
            loginStatus = 0; //LOGGED OUT
          } else {
            loginStatus = 1; //LOGGED IN
          }
        }

        asp.loginStatus = loginStatus;
      }

      return res.status(200).json({
        success: true,
        data: payload.asps,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async rsaTechnicianOverAllMapViewLoginDetail(req: any, res: any) {
    try {
      const payload = req.body;
      const technicianIds = [...new Set(payload.technicians.map((technician: any) => technician.id))];
      const users: any = await User.findAll({
        attributes: [
          "id",
          "entityId",
          "inShift",
          "lastLoginDateTime",
          "lastLogoutDateTime",
        ],
        where: {
          entityId: { [Op.in]: technicianIds },
          userTypeId: 143, //ASP Mechanic
        },
        paranoid: false,
      });

      for (const technician of payload.technicians) {
        let loginStatus = 0;

        // For COCO technicians, check attendance logs by userId
        const user = users.find(
          (userRecord: any) => userRecord.entityId === technician.id
        );

        if (user) {
          // Check attendance logs where userId matches technician's user ID
          const attendanceWhere: any = {
            userId: user.id,
            shiftId: { [Op.ne]: 1 }, //Not Weekly Off
          };

          // If startDate is provided, use start and end of that day, ignoring endDate (even if also provided)
          let startDate, endDate;
          if (payload.startDate) {
            startDate = moment.tz(payload.startDate, "Asia/Kolkata").startOf("day").format("YYYY-MM-DD HH:mm:ss");
            endDate = moment.tz(payload.startDate, "Asia/Kolkata").endOf("day").format("YYYY-MM-DD HH:mm:ss");
          } else {
            startDate = moment.tz("Asia/Kolkata").startOf("day").format("YYYY-MM-DD HH:mm:ss");
            endDate = moment.tz("Asia/Kolkata").endOf("day").format("YYYY-MM-DD HH:mm:ss");
          }

          attendanceWhere.createdAt = {
            [Op.between]: [startDate, endDate],
          };

          const attendanceLog: any = await AttendanceLog.findOne({
            attributes: ["id"],
            where: attendanceWhere,
            include: {
              model: User,
              as: "user",
              required: true,
              attributes: ["id"],
              where: {
                inShift: 1,
              },
            },
            order: [["id", "DESC"]],
          });

          if (!attendanceLog) {
            loginStatus = 0; //LOGGED OUT
          } else {
            loginStatus = 1; //LOGGED IN
          }
        }

        technician.loginStatus = loginStatus;
      }

      return res.status(200).json({
        success: true,
        data: payload.technicians,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async checkUserWithRole(req: any, res: any) {
    try {
      const { id, roleId } = req.body;
      let arrayRole = roleId;
      if (typeof roleId == "number") {
        arrayRole = [roleId];
      }
      User.findOne({
        where: {
          id: id,
          roleId: {
            [Op.in]: arrayRole,
          },
        },
      })
        .then(async (user: any) => {
          if (!user) {
            return res
              .status(200)
              .json({ success: false, error: "No users found" });
          } else {
            return res
              .status(200)
              .json({ success: true, message: "User found", user });
          }
        })
        .catch((err: any) => {
          return res.status(500).json({
            success: false,
            error: err.message,
          });
        });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  public async getUserStatus(req: any, res: any) {
    try {
      const payload = req.body;
      if (payload.userId) {
        const user: any = await User.findOne({
          where: {
            id: payload.userId,
          },
        });

        if (!user) {
          return res.status(200).json({
            success: false,
            error: "User Not Found",
          });
        }

        const userLogin: any = await UserLogins.findOne({
          where: {
            userId: payload.userId,
          },
        });

        if (userLogin) {
          const masterResult = await axios.post(
            `${masterService}/${endpointMaster.getUserStatus}`,
            { id: userLogin.dataValues.userStatus }
          );
          userLogin.dataValues.userStatusName = masterResult.data.success
            ? masterResult.data.data.name
            : null;
          return res.status(200).json({
            success: true,
            data: userLogin,
          });
        } else {
          return res.status(200).json({
            success: false,
            error: "User Login Not Found",
          });
        }
      } else {
        return res.status(200).json({
          success: false,
          error: "User ID is required",
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  //USED IN CASE, SUB SERVICE, REIMBURSEMENT LISTING, AGENT PRODUCTIVITY API
  public async getAgentsByRole(req: any, res: any) {
    try {
      const payload = req.body;
      const agents = await User.findAll({
        attributes: ["id", "name", "levelId"],
        where: payload.where,
        paranoid: false,
      });

      if (agents.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Agents not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: agents,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async getMechanicLoginData(req: any, res: any) {
    try {
      const payload = req.body;
      if (payload.rows.length === 0) {
        return res.status(200).json({
          success: false,
          error: "No data found",
        });
      }

      const entityIds = payload.rows.map((row: any) => row.id);
      const users = await User.findAll({
        attributes: [
          "id",
          "entityId",
          "lastLoginDateTime",
          "lastLogoutDateTime",
        ],
        where: {
          entityId: entityIds,
          userTypeId: 143,
        },
        paranoid: false,
      });

      const updatedRows = payload.rows.map((row: any) => {
        const user: any = users.find((user: any) => user.entityId === row.id);
        return {
          ...row,
          userId: user?.id || null,
          lastLoginDateTime: user?.lastLoginDateTime
            ? moment
              .tz(user.lastLoginDateTime, "Asia/Kolkata")
              .format("DD/MM/YYYY hh:mm A")
            : null,
          loginStatus:
            user?.lastLoginDateTime && !user?.lastLogoutDateTime
              ? "Active"
              : "Inactive",
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          count: payload.count,
          rows: updatedRows,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async generateLoginOtp(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const validatorRules = {
        mobileNumber: "required|string|digits:10",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const user = await User.findOne({
        attributes: ["id", "userName"],
        where: {
          userName: payload.mobileNumber.trim(),
        },
      });

      if (!user) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      const otp = Math.floor(1000 + Math.random() * 9000);
      const smsDetails = {
        phoneNumber: payload.mobileNumber,
        message: `Your One-Time Password (OTP) for login is ${otp}. Please do not share it with anyone. Team TVS AUTO ASSIST`,
      };
      sendSms(smsDetails, smsInfo, smsInfo.loginOtpTemplateId);

      await User.update(
        {
          otp: otp,
        },
        {
          where: {
            id: user.dataValues.id,
          },
          transaction,
        }
      );

      await transaction.commit();
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        otp: otp,
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  //USED FOR MASTER IMPORT FUNCTIONALITY
  public async importGetUserDetails(req: any, res: any) {
    try {
      const payload = req.body;
      const [
        regionalManagers,
        aspUsers,
        aspMechanicUsers,
        cocoVehicleHelperUsers,
        roleUserDetails,
        userDetails,
        dealerUsers,
        allRoles,
        roleDetails,
      ]: any = await Promise.all([
        payload?.rmIds?.length > 0
          ? User.findAll({
            where: {
              id: { [Op.in]: payload.rmIds },
            },
            attributes: [
              "id",
              "entityId",
              "name",
              "userName",
              "mobileNumber",
            ],
            paranoid: false,
          })
          : Promise.resolve(null),
        payload?.aspIds?.length > 0
          ? User.findAll({
            where: {
              entityId: { [Op.in]: payload.aspIds },
              userTypeId: 142, //ASP
            },
            attributes: [
              "id",
              "entityId",
              "name",
              "userName",
              "mobileNumber",
            ],
            paranoid: false,
          })
          : Promise.resolve(null),
        //USED IN ASP MECHANIC IMPORT
        payload?.aspMechanicIds?.length > 0
          ? User.findAll({
            where: {
              entityId: { [Op.in]: payload.aspMechanicIds },
              roleId: 5, //ASP MECHANIC
            },
            attributes: [
              "id",
              "entityId",
              "name",
              "userName",
              "mobileNumber",
            ],
            paranoid: false,
          })
          : Promise.resolve(null),
        //USED IN COCO VEHICLE HELPER IMPORT
        payload?.cocoVehicleHelperIds?.length > 0
          ? User.findAll({
            where: {
              entityId: { [Op.in]: payload.cocoVehicleHelperIds },
              userTypeId: 144, //COCO VEHICLE HELPER
            },
            attributes: [
              "id",
              "entityId",
              "name",
              "userName",
              "mobileNumber",
            ],
            paranoid: false,
          })
          : Promise.resolve(null),
        //USED IN CITY IMPORT
        payload?.roleIds?.length > 0
          ? User.findAll({
            where: {
              roleId: { [Op.in]: payload.roleIds },
            },
            attributes: ["id", "name", "userName", "roleId", "entityId"],
            paranoid: false,
          })
          : Promise.resolve(null),
        payload?.userIds?.length > 0
          ? User.findAll({
            where: {
              id: { [Op.in]: payload.userIds },
            },
            attributes: ["id", "name", "userName", "roleId"],
            paranoid: false,
          })
          : Promise.resolve(null),
        //USED IN DEALER IMPORT
        payload?.dealerIds?.length > 0
          ? User.findAll({
            where: {
              entityId: { [Op.in]: payload.dealerIds },
              roleId: 2, //Dealer
            },
            attributes: [
              "id",
              "entityId",
              "name",
              "userName",
              "mobileNumber",
            ],
            paranoid: false,
          })
          : Promise.resolve(null),
        //USED IN SLA VIOLATE REASON IMPORT
        payload?.getAllRoles
          ? Role.findAll({
            attributes: ["id", "name"],
            paranoid: false,
          })
          : Promise.resolve(null),
        payload?.rolePrimaryIds?.length > 0
          ? Role.findAll({
            where: {
              id: { [Op.in]: payload.rolePrimaryIds },
            },
            attributes: ["id", "name"],
            paranoid: false,
          })
          : Promise.resolve(null),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          regionalManagers,
          aspUsers,
          aspMechanicUsers,
          cocoVehicleHelperUsers,
          roleUserDetails,
          userDetails,
          dealerUsers,
          allRoles,
          roleDetails,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  // Save Map View Filters
  public async saveMapViewFilters(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        userId: "required|numeric",
        filters: "required",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { userId, filters } = payload;

      const user = await User.findOne({
        where: { id: userId },
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      // Update user with filters (stored as JSON)
      await User.update(
        { mapViewFilters: filters },
        { where: { id: userId } }
      );

      return res.status(200).json({
        success: true,
        message: "Map view filters saved successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to save map view filters",
      });
    }
  }

  // Get Map View Filters
  public async getMapViewFilters(req: any, res: any) {
    try {
      const payload = req.query;
      const validatorRules = {
        userId: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { userId } = payload;

      const user = await User.findOne({
        where: { id: userId },
        attributes: ["id", "mapViewFilters"],
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      // Return filters or empty object if none
      const filters = (user as any).mapViewFilters || {};

      return res.status(200).json({
        success: true,
        data: filters,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to get map view filters",
      });
    }
  }

  // Delete Map View Filters
  public async deleteMapViewFilters(req: any, res: any) {
    try {
      const payload = req.body;
      const validatorRules = {
        userId: "required|numeric",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }

      const { userId } = payload;

      const user = await User.findOne({
        where: { id: userId },
      });

      if (!user) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      // Set mapViewFilters to null
      await User.update(
        { mapViewFilters: null },
        { where: { id: userId } }
      );

      return res.status(200).json({
        success: true,
        message: "Map view filters deleted successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to delete map view filters",
      });
    }
  }

  /**
   * Auto-end breaks/meal breaks that exceed their allowed time limits
   * Called by cron scheduler every minute
   * Updates endDateTime to startDateTime + allowed limit and sets user status to Away (1059)
   */
  public async autoEndBreaksExceedingLimits(req: any, res: any) {
    try {
      const today = moment.tz("Asia/Kolkata").format("YYYY-MM-DD");
      const now = moment.tz("Asia/Kolkata");

      // Get all ongoing breaks/lunches for today
      const ongoingBreaks = await UserBreakLogs.findAll({
        where: {
          date: today,
          endDateTime: {
            [Op.is]: null,
          },
          userStatus: {
            [Op.in]: [1058, 1060], // Break or Meal Break
          },
        },
      });


      const breakLimit = parseInt(process.env.BREAK_SECONDS as string) || 1200;
      const mealBreakLimit = parseInt(process.env.MEAL_BREAK_SECONDS as string) || 2400;

      for (const breakLog of ongoingBreaks) {
        const startDateTime = moment.tz(breakLog.dataValues.startDateTime, "Asia/Kolkata");
        const currentDuration = now.diff(startDateTime, "seconds");
        const allowedLimit = breakLog.dataValues.userStatus === 1058 ? breakLimit : mealBreakLimit;

        if (currentDuration > allowedLimit) {
          // Calculate endDateTime as startDateTime + limit
          const endDateTime = startDateTime.clone().add(allowedLimit, "seconds");

          // Update UserBreakLogs
          await UserBreakLogs.update(
            {
              endDateTime: endDateTime.toDate(),
              duration: allowedLimit.toString(),
            },
            {
              where: { id: breakLog.dataValues.id },
            }
          );
        }
      }

      return res.status(200).json({
        success: true,
        message: "Auto ended breaks exceeding limits",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }
}

const userLoginCountUpdate = async (field: any, userId: any, value: any) => {
  try {
    let userLogin: any = await UserLogins.findOne({
      where: { userId: userId },
    });
    if (userLogin) {
      userLogin[field] = userLogin[field] + value;
      if (userLogin[field] >= 0) {
        return await userLogin.save();
      }
    }
  } catch (error: any) {
    throw error;
  }
};

function addMinutes(date: any, minutes: number) {
  date.setMinutes(date.getMinutes() + minutes);
  return date;
}

function validateInput(input: any) {
  // Regular expression for email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Regular expression for mobile number validation
  const mobileRegex = /^[0-9]{10}$/;

  // Check if the input is a valid email
  if (emailRegex.test(input)) {
    return {
      success: true,
      inputType: "email",
    };
  }

  // Check if the input is a valid mobile number
  if (mobileRegex.test(input)) {
    return {
      success: true,
      inputType: "mobile",
    };
  }

  // If neither email nor mobile number, return an error message
  return {
    success: false,
    error: "Please enter a valid email or mobile number.",
  };
}

const getRecentAttendance: any = async (userId: number) => {
  try {
    const recentAttendance: any = await AttendanceLog.findOne({
      attributes: [
        "id",
        "shiftId",
        "vehicleId",
        "shiftStartDateTime",
        "balanceShiftDuration",
        "shiftEndDateTime",
        "isShiftInHold",
      ],
      where: {
        userId: userId,
      },
      order: [["id", "DESC"]],
      include: {
        model: AttendanceExtendLog,
        as: "attendanceExtendLogs",
        required: false,
        attributes: ["id", "duration"],
        limit: 1,
        order: [["id", "DESC"]],
      },
    });

    if (!recentAttendance) {
      return {
        success: false,
        error: "Recent attendance log not found",
      };
    }

    if (recentAttendance) {
      //CONVERT SHIFT END DATE TIME IN MILLI SECONDS
      recentAttendance.dataValues.shiftEndDateTimeInMilliSeconds = moment
        .tz(recentAttendance.dataValues.shiftEndDateTime, "Asia/Kolkata")
        .valueOf();

      // NEED TO CHECK WITH JENNIFER
      // RECENT EXTENDED SHIFT EXISTS
      if (recentAttendance.attendanceExtendLogs.length > 0) {
        // RECENT EXTENDED SHIFT DURATION IN SECONDS
        recentAttendance.dataValues.shiftEndDurationInSeconds =
          recentAttendance.attendanceExtendLogs[0].dataValues.duration;
      } else {
        // RECENT EXTENDED SHIFT NOT EXISTS
        const startMoment = moment.tz(
          recentAttendance.dataValues.shiftStartDateTime,
          "Asia/Kolkata"
        );
        const endMoment = moment.tz(
          recentAttendance.dataValues.shiftEndDateTime,
          "Asia/Kolkata"
        );
        const durationMilliseconds = endMoment.diff(startMoment);
        const durationSeconds = durationMilliseconds / 1000;
        recentAttendance.dataValues.shiftEndDurationInSeconds = durationSeconds;
      }
    }

    return {
      success: true,
      recentAttendance: recentAttendance,
    };
  } catch (error: any) {
    throw error;
  }
};

const attendanceEndShiftHandler: any = async (
  payload: any,
  transaction: any
) => {
  try {
    const v = {
      attendanceLogId: "required|numeric",
      shiftEndTime: "required|string",
      reason: "string",
    };
    const errors = await RequestValidator.validateParams(payload, v);
    if (errors) {
      return {
        success: false,
        errors: errors,
      };
    }

    const attendanceLog: any = await AttendanceLog.findOne({
      where: { id: payload.attendanceLogId },
      attributes: [
        "id",
        "shiftStartDateTime",
        "shiftEndDateTime",
        "actualShiftEndDateTime",
        "userId",
        "balanceShiftDuration",
        "totalShiftDuration",
        "vehicleId",
      ],
      transaction: transaction,
    });
    if (!attendanceLog) {
      return {
        success: false,
        error: "Attendance log not found",
      };
    }

    if (attendanceLog.dataValues.actualShiftEndDateTime) {
      return {
        success: false,
        error: "Shift has already ended.",
      };
    }

    const [user, shiftRecentExtendLog]: any = await Promise.all([
      User.findOne({
        where: { id: attendanceLog.dataValues.userId },
        attributes: ["id", "entityId", "roleId"],
      }),
      AttendanceExtendLog.findOne({
        attributes: ["id", "duration", "createdAt"],
        where: {
          attendanceLogId: attendanceLog.dataValues.id,
        },
        order: [["id", "DESC"]],
        transaction: transaction,
      }),
    ]);

    if (!user) {
      return {
        success: false,
        error: "User not found",
      };
    }

    // CONVERT MILLISECONDS TO DATE TIME (SINCE shiftStartTime value is in milliseconds)
    const actualShiftEndDateTime = moment.tz(
      Number(payload.shiftEndTime),
      "Asia/Kolkata"
    );

    const attendanceLogUpdateData: any = {
      actualShiftEndDateTime: actualShiftEndDateTime.toDate(),
      actualShiftEndReason: payload.reason ? payload.reason : null,
    };

    // SHIFT IS EXTENDED
    if (shiftRecentExtendLog) {
      const shiftRecentExtendCreatedAt = moment.tz(
        shiftRecentExtendLog.dataValues.createdAt,
        "Asia/Kolkata"
      );
      const shiftEndDateTime = actualShiftEndDateTime;

      // DIFFERENCE OF RECENT EXTENDED LOG CREATED AT AND ACTUAL SHIFT END DATE TIME TO FIND THE EXACT DURATION OF EXTENDED SHIFT
      const actualShiftEndDurationOfRecentExtendedShit = shiftEndDateTime.diff(
        shiftRecentExtendCreatedAt,
        "seconds"
      );

      // IF EXTENDED SHIFT DURATION > ACTUAL SHIFT END DURATION OF EXTENDED SHIFT (WHICH MEANS SHIFT MANUALY ENDED BEFORE ACTUAL SHIFT END)
      if (
        parseFloat(shiftRecentExtendLog.dataValues.duration) >
        actualShiftEndDurationOfRecentExtendedShit
      ) {
        const differenceBtwExtendedAndActualShiftEndDuration =
          +shiftRecentExtendLog.dataValues.duration -
          +actualShiftEndDurationOfRecentExtendedShit;

        //TOTAL SHIFT DURATION = TOTAL SHIFT - NOT USED SHIFT DURATION
        attendanceLogUpdateData.totalShiftDuration =
          +attendanceLog.dataValues.totalShiftDuration -
          +differenceBtwExtendedAndActualShiftEndDuration;

        //BALANCE SHIFT DURATION = BALANCE SHIFT + NOT USED SHIFT DURATION
        attendanceLogUpdateData.balanceShiftDuration =
          +attendanceLog.dataValues.balanceShiftDuration +
          +differenceBtwExtendedAndActualShiftEndDuration;
      }
    } else {
      // SHIFT IS NOT EXTENDED
      const shiftStartDateTime = moment.tz(
        attendanceLog.dataValues.shiftStartDateTime,
        "Asia/Kolkata"
      );
      const actualShiftEndDateTimeMoment = actualShiftEndDateTime;

      //TOTAL SHIFT = DIFFERENCE OF ACTUAL SHIFT END DATE TIME AND SHIFT START DATE TIME
      attendanceLogUpdateData.totalShiftDuration = Math.abs(
        actualShiftEndDateTimeMoment.diff(shiftStartDateTime, "seconds")
      );

      const estimatedShiftEndDateTime = moment.tz(
        attendanceLog.dataValues.shiftEndDateTime,
        "Asia/Kolkata"
      );
      const formattedActualShiftEndDateTime = actualShiftEndDateTimeMoment;

      // IF EST SHIFT END DATE TIME > ACTUAL SHIFT END DATE TIME (IT MEANS SHIFT ENDED BY MANUALY BEFORE THE PLANNED ONE)
      if (
        estimatedShiftEndDateTime.toDate() >
        formattedActualShiftEndDateTime.toDate()
      ) {
        const differenceInSeconds = estimatedShiftEndDateTime.diff(
          formattedActualShiftEndDateTime,
          "seconds"
        );
        // BALANCE SHIFT = BALANCE SHIFT + (DIFF OF ACTUAL SHIFT END DATE TIME AND EST SHIFT END DATE TIME)
        attendanceLogUpdateData.balanceShiftDuration =
          +attendanceLog.dataValues.balanceShiftDuration + +differenceInSeconds;
      }
    }

    await Promise.all([
      AttendanceLog.update(attendanceLogUpdateData, {
        where: {
          id: attendanceLog.dataValues.id,
        },
        transaction,
      }),
      User.update(
        {
          inShift: 0,
        },
        {
          where: {
            id: user.dataValues.id,
          },
          transaction,
        }
      ),
    ]);

    const removeVehicleRequests: any = {};
    if (user.dataValues.roleId == 5) {
      //ASP MECHANIC
      removeVehicleRequests.aspMechanicIds = [user.dataValues.entityId];
      // Pass vehicleId to null lastLocationAttendanceLogId
      if (attendanceLog.dataValues.vehicleId) {
        removeVehicleRequests.vehicleIds = [attendanceLog.dataValues.vehicleId];
      }
    } else if (user.dataValues.roleId == 9) {
      //OWN PATROL VEHICLE HELPER
      removeVehicleRequests.ownPatrolVehicleHelperIds = [
        user.dataValues.entityId,
      ];
    }

    const removeVehicleResponse = await axios.post(
      `${masterService}/${endpointMaster.attendanceRemoveVehicle}`,
      removeVehicleRequests
    );
    if (!removeVehicleResponse.data.success) {
      return removeVehicleResponse.data;
    }

    return {
      success: true,
      message: "Shift ended successfully",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message,
    };
  }
};

const removeOldFcmTokens = async (userId: any) => {
  try {
    const recentUserFcmTokens = await Fcmtoken.findAll({
      attributes: ["id"],
      where: {
        userId: userId,
      },
      limit: 4,
      order: [["id", "DESC"]],
    });

    if (recentUserFcmTokens.length > 0) {
      const recentUserFcmTokenIds = recentUserFcmTokens.map(
        (recentUserFcmToken: any) => recentUserFcmToken.dataValues.id
      );

      await Fcmtoken.destroy({
        where: {
          id: {
            [Op.notIn]: recentUserFcmTokenIds,
          },
          userId: userId,
        },
      });
    }
  } catch (error) {
    throw error;
  }
};

const updateUserLogin = async (payload: any, userId: any) => {
  try {
    // shift validate
    const validateShiftType = validateShift(new Date());

    let shiftType: number;
    if (validateShiftType == "1") {
      // Morning Shift
      shiftType = 1;
    } else if (validateShiftType == "2") {
      shiftType = 2;
    } else {
      shiftType = 3;
    }

    let userLoginData: any = {
      shiftType: shiftType,
      userStatus: 1056, // By default user is online
      userStatusMode: 0, //MANUAL
      loggedInAt: new Date(),
      loggedOutAt: null,
      ipLoggedIn: payload.ip !== null ? payload.ip : null,
      userLatitude: payload.latitude !== null ? payload.latitude : null,
      userLongitute: payload.longitude !== null ? payload.longitude : null,
    };

    const userLoginExists: any = await UserLogins.findOne({
      where: { userId: userId },
    });

    if (userLoginExists) {
      await UserLogins.update(userLoginData, {
        where: { userId: userId },
      });
    } else {
      userLoginData.userId = userId;
      await UserLogins.create(userLoginData);
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Determines the shift type based on the current time.
 *
 * @param {Date} currentTime - The current time to validate against the shift periods.
 * @return {string} The shift type: "Morning Shift", "Night Shift", or "Outside Shift Hours".
 */
const validateShift = (currentTime: Date): string => {
  // Define shift times
  const morningShiftStart = new Date(currentTime);
  morningShiftStart.setHours(7, 0, 0, 0); // 7:00 AM

  const morningShiftEnd = new Date(currentTime);
  morningShiftEnd.setHours(13, 0, 0, 0); // 1:00 PM

  const nightShiftStart = new Date(currentTime);
  nightShiftStart.setHours(19, 0, 0, 0); // 7:00 PM

  const nightShiftEnd = new Date(currentTime);
  nightShiftEnd.setHours(6, 0, 0, 0); // 6:00 AM of the next day
  nightShiftEnd.setDate(nightShiftEnd.getDate() + 1); // Ensure it's the next day

  // Validate the current time against the shift periods
  if (isWithinTimeRange(morningShiftStart, morningShiftEnd, currentTime)) {
    return "1";
  } else if (isWithinTimeRange(nightShiftStart, nightShiftEnd, currentTime)) {
    return "2";
  } else {
    return "3";
  }
};

const isWithinTimeRange = (
  startTime: Date,
  endTime: Date,
  currentTime: Date
): boolean => {
  return currentTime >= startTime && currentTime <= endTime;
};

const getAttendance = async (userId: any, month: any, year: any) => {
  try {
    const startOfMonth = moment
      .tz([year, month - 1], "Asia/Kolkata")
      .startOf("month")
      .format("YYYY-MM-DD HH:mm:ss");
    const endOfMonth = moment
      .tz([year, month - 1], "Asia/Kolkata")
      .endOf("month")
      .format("YYYY-MM-DD HH:mm:ss");

    const attendanceRecords = await AttendanceLog.findAll({
      attributes: [
        "id",
        "shiftId",
        "shiftStartDateTime",
        "shiftEndDateTime",
        "createdAt",
      ],
      where: {
        userId: userId,
        [Op.or]: [
          { shiftStartDateTime: { [Op.between]: [startOfMonth, endOfMonth] } },
          { shiftEndDateTime: { [Op.between]: [startOfMonth, endOfMonth] } },
          {
            [Op.and]: [
              { shiftStartDateTime: null }, // For week-off entries
              {
                createdAt: {
                  [Op.between]: [startOfMonth, endOfMonth],
                },
              },
            ],
          },
        ],
      },
    });

    return attendanceRecords.map((record: any) => ({
      createdAt: record.createdAt
        ? moment.tz(record.createdAt, "Asia/Kolkata").format("YYYY-MM-DD")
        : null,
      shiftStartDateTime: record.shiftStartDateTime,
      shiftEndDateTime: record.shiftEndDateTime,
      shiftId: record.shiftId,
    }));
  } catch (error: any) {
    throw error;
  }
};

const generateAttendanceReport = async (userId: any, month: any, year: any) => {
  try {
    const attendance = await getAttendance(userId, month, year);
    const currentDate = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");

    let presentDates: string[] = [];
    attendance.forEach((record) => {
      if (record.shiftStartDateTime) {
        const start = moment
          .tz(record.shiftStartDateTime, "Asia/Kolkata")
          .startOf("day");
        const end = record.shiftEndDateTime
          ? moment.tz(record.shiftEndDateTime, "Asia/Kolkata").startOf("day")
          : start;

        // Generate all dates between start and end, inclusive
        for (let date = start; date.isSameOrBefore(end); date.add(1, "day")) {
          if (date.isSameOrBefore(currentDate)) {
            presentDates.push(
              moment.tz(date, "Asia/Kolkata").format("YYYY-MM-DD")
            );
          }
        }
      }
    });
    presentDates = [...new Set(presentDates)]; // Remove duplicates

    let weekOffDates = attendance
      .filter(
        (record) =>
          record.shiftId == 1 &&
          moment
            .tz(record.createdAt, "Asia/Kolkata")
            .isSameOrBefore(currentDate)
      )
      .map((record) =>
        moment.tz(record.createdAt, "Asia/Kolkata").format("YYYY-MM-DD")
      )
      .filter((date) => !presentDates.includes(date)); // Exclude present dates from week-off dates
    weekOffDates = [...new Set(weekOffDates)]; // Remove duplicates

    const startOfMonth = moment.tz([year, month - 1], "Asia/Kolkata");
    const endOfMonth = startOfMonth.clone().endOf("month");

    const allDates = [];
    for (
      let date = startOfMonth;
      date.isBefore(endOfMonth) || date.isSame(endOfMonth);
      date.add(1, "day")
    ) {
      allDates.push(date.format("YYYY-MM-DD"));
    }

    const absentDates = allDates.filter(
      (date) =>
        !presentDates.includes(date) &&
        !weekOffDates.includes(date) &&
        moment.tz(date, "Asia/Kolkata").isSameOrBefore(currentDate)
    );
    const futureDates = allDates.filter((date) =>
      moment.tz(date, "Asia/Kolkata").isAfter(currentDate)
    );

    return {
      present: presentDates,
      absent: [...new Set(absentDates)],
      weekOff: weekOffDates,
      future: [...new Set(futureDates)],
    };
  } catch (error: any) {
    throw error;
  }
};

const createUserLog = async (user: any, payload: any) => {
  try {
    const createdUserLog = await UserLog.create({
      userId: user.dataValues.id,
      ipAddress: payload.ip,
      latitude: payload.latitude,
      longitude: payload.longitude,
      appVersion: payload.appVersion ? payload.appVersion : null,
      deviceName: payload.deviceName ? payload.deviceName : null,
      deviceOs: payload.deviceOs ? payload.deviceOs : null,
      deviceOsVersion: payload.deviceOsVersion ? payload.deviceOsVersion : null,
      callCenterId: user.dataValues.callCenterId ? user.dataValues.callCenterId : null,
      loginDateTime: new Date(),
    });

    utils.createReportSyncTableRecord("loginLogoutReportDetails", [
      createdUserLog.dataValues.id,
    ]);

    if (user.dataValues.roleId == 5) {
      //Asp mechanic
      utils.createReportSyncTableRecord("mechanicStatusReportDetails", [
        createdUserLog.dataValues.id,
      ]);
    }

    return {
      success: true,
      userLogId: createdUserLog.dataValues.id,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message,
    };
  }
};

const updateUserLog = async (payload: any) => {
  try {
    await UserLog.update(
      { logoutDateTime: new Date() },
      {
        where: {
          id: payload.userLogId,
          logoutDateTime: { [Op.is]: null },
        },
      }
    );

    utils.createReportSyncTableRecord("loginLogoutReportDetails", [
      payload.userLogId,
    ]);

    return {
      success: true,
      message: "User log updated successfully",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message,
    };
  }
};

const userController = new UserController();
export default userController;
