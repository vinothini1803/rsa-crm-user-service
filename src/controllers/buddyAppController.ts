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
  UserLog,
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

class BuddyAppController {
  private static defaultLimit: number = 10;
  private static defaultOffset: number = 0;

  constructor() { }

  // Send OTP for Buddy App
  public async sendOtp(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const validatorRules = {
        mMobileNumber: "required|string|digits:10",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: errors.toString(),
        });
      }

      const user = await User.findOne({
        attributes: ["id", "userName"],
        where: {
          userName: payload.mMobileNumber.trim(),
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
        phoneNumber: payload.mMobileNumber,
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
        mOTP: otp,
        mUid: user.dataValues.id,
        mVehicleNumber: null, // NEED CLARIFICATION
        mIsActive: true, // NEED CLARIFICATION
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  // Verify OTP for Buddy App
  public async verifyOtp(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;

      // Create a copy of payload with standard field names for validation
      const validationPayload = { ...payload };
      validationPayload.mobileNumber = payload.mMobileNumber;
      validationPayload.uid = payload.mUid;
      validationPayload.otp = payload.mOTP;
      validationPayload.latitude = payload.mLatitude;
      validationPayload.longitude = payload.mLongitude;
      validationPayload.empId = payload.mEmpId;
      validationPayload.appVersion = payload.mAppVersion;
      validationPayload.deviceFcmToken = payload.mDeviceFcmToken;
      validationPayload.deviceName = payload.mDeviceName;
      validationPayload.deviceOs = payload.mDeviceOS;
      validationPayload.deviceTime = payload.mDeviceTime;
      validationPayload.deviceOsVersion = payload.mDeviceOSversion;

      const validatorRules = {
        mobileNumber: "required|string|digits:10",
        uid: "required|numeric",
        otp: "required|string|digits:4",
        latitude: "string",
        longitude: "string",
        empId: "string",
        appVersion: "string",
        deviceFcmToken: "string",
        deviceName: "string",
        deviceOs: "string",
        deviceTime: "string",
        deviceOsVersion: "string",
      };
      const errors = await RequestValidator.validateParams(
        validationPayload,
        validatorRules
      );
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: errors.toString(),
        });
      }

      const user = await User.findOne({
        where: {
          id: payload.mUid,
          userName: payload.mMobileNumber,
          otp: payload.mOTP,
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
        transaction,
      });

      if (!user) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "Invalid OTP",
        });
      }

      //PERMISSION
      if (user.dataValues.role.permissions.length > 0) {
        const permissionIds = user.dataValues.role.permissions.map(
          (permission: any) => permission.dataValues.permissionId
        );
        const permissionDetails = await Permission.findAll({
          attributes: ["id", "name"],
          where: {
            id: {
              [Op.in]: permissionIds,
            },
          },
          transaction,
        });

        if (permissionDetails.length > 0) {
          for (const permissionVal of user.dataValues.role.permissions) {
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

      user.dataValues.userLogId = null;
      payload.ip = clientIP || null; // Ensure we set it even if null
      const userLogCreateResponse: any = await createUserLog(
        user,
        payload,
        transaction
      );
      if (userLogCreateResponse.success) {
        user.dataValues.userLogId = userLogCreateResponse.userLogId;
      }

      // Increment tokenVersion to invalidate old sessions
      user.dataValues.tokenVersion = (user.dataValues.tokenVersion || 0) + 1;
      const tokenObject = utils.issueJWT(user);
      let isOwnPatrol = null;
      let aspId = null;
      //ASP
      if (user.dataValues.userTypeId == 142) {
        isOwnPatrol = entityData?.isOwnPatrol == 1 ? true : false; // 1 --> Own Patrol / 0 --> Third Party
        aspId = entityData?.id || user.dataValues.entityId;
      } else if (user.dataValues.userTypeId == 143) {
        //ASP MECHANIC
        isOwnPatrol = entityData?.aspTypeId == 771 ? true : false; // 771 --> Coco Technician / 772 --> 3rd Party Technician
        aspId = entityData?.aspId || null;
      } else if (user.dataValues.userTypeId == 144) {
        //OWN PATROL VEHICLE HELPER
        isOwnPatrol = true; // Always true for own patrol vehicle helper
      }

      // Get attendance log details for COCO technician (ASP mechanic) in shift
      let attendanceLogId: number | null = null;
      let attendanceShiftId: number | null = null;
      let attendanceShiftName: string | null = null;
      //IF USER TYPE IS ASP MECHANIC AND IS OWN PATROL AND IN SHIFT
      if (user.dataValues.userTypeId == 143 && isOwnPatrol && user.dataValues.inShift == 1) {
        const activeAttendanceLog: any = await AttendanceLog.findOne({
          where: {
            userId: user.dataValues.id,
            shiftId: {
              [Op.ne]: 1, //NOT WEEKLY OFF
            },
            actualShiftEndDateTime: {
              [Op.is]: null, // Shift has not ended
            },
          },
          attributes: ["id", "shiftId"],
          order: [["id", "DESC"]],
          transaction,
        });

        if (activeAttendanceLog) {
          attendanceLogId = activeAttendanceLog.dataValues.id;
          attendanceShiftId = activeAttendanceLog.dataValues.shiftId;

          // Get shift name from Master Service using formData endpoint
          if (attendanceShiftId) {
            const shiftFormDataResponse: any = await axios.post(
              `${masterService}/attendance/formData`,
              {
                roleId: user.dataValues.roleId,
                entityId: user.dataValues.entityId,
                routeOrigin: "buddyApp",
              }
            );
            if (shiftFormDataResponse?.data?.success && shiftFormDataResponse.data.data?.shifts) {
              const shift = shiftFormDataResponse.data.data.shifts.find(
                (s: any) => s.id == attendanceShiftId
              );
              if (shift) {
                attendanceShiftName = shift.name;
              }
            }
          }
        }
      }

      const userData: any = {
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
        userLogId: user.dataValues.userLogId,
        aspId: aspId,
        inShift: user.dataValues.inShift || false,
        attendanceLogId: attendanceLogId,
        attendanceShiftId: attendanceShiftId,
        attendanceShiftName: attendanceShiftName,
      };

      await Promise.all([
        //REMOVE OLD FCM TOKENS
        removeOldFcmTokens(user.dataValues.id, transaction),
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
            transaction,
          },
        ),
      ]);

      await transaction.commit();
      return res.status(200).json({
        success: true,
        message: "OTP verified successfully",
        mUid: user.dataValues.id,
        mAuthToken: tokenObject.token,
        mAspCode: user.dataValues.code,
        mUserData: userData,
        mOwnPatrol: isOwnPatrol,
        // mVehicleNumber: "", // Not available in basic user data
        mName: user.dataValues.name,
        mUserName: user.dataValues.userName,
        mEmail: user.dataValues.email,
        mContactNumber: user.dataValues.mobileNumber,
        mImage: user.dataValues.profileName,
        mIsActive: true,
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  // Resend OTP for Buddy App
  public async resendOtp(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;
      const validatorRules = {
        mMobileNumber: "required|string|digits:10",
      };
      const errors = await RequestValidator.validateParams(
        payload,
        validatorRules
      );
      if (errors) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: errors.toString(),
        });
      }

      const user = await User.findOne({
        attributes: ["id", "userName"],
        where: {
          userName: payload.mMobileNumber.trim(),
        },
        transaction,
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
        phoneNumber: payload.mMobileNumber,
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
        message: "OTP resent successfully",
        mOTP: otp,
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  // Logout for Buddy App
  public async logout(req: any, res: any) {
    const transaction = await sequelize.transaction();
    try {
      const payload = req.body;

      // User ID comes from authenticated token, FCM token from request body
      const userId = payload.userId; // Set by API Gateway from auth token
      const fcmToken = payload.mDeviceFcmToken; // FCM token from mobile app

      // Validate inputs
      if (!userId) {
        await transaction.rollback();
        return res.status(200).json({
          success: false,
          error: "User ID is required",
        });
      }

      if (fcmToken) {
        const userFcmTokenExists = await Fcmtoken.findOne({
          where: {
            userId: userId,
            [Op.and]: [
              { fcmToken: fcmToken },
              {
                fcmToken: {
                  [Op.notLike]: "%invalid token%", // Exclude invalid tokens from the list
                },
              },
            ],
          },
          transaction,
        });
        if (!userFcmTokenExists) {
          await transaction.rollback();
          return res.status(200).json({
            success: false,
            error: "User FCM token not found",
          });
        }
        await userFcmTokenExists.destroy({ transaction });
      }

      //UPDATE LAST LOGOUT DATE TIME
      await Promise.all([
        User.update(
          { lastLogoutDateTime: new Date(), isLoggedIn: 0, tokenExpiryAt: null },
          {
            where: {
              id: userId,
            },
            transaction,
          }
        ),
        UserLogins.update(
          { userStatus: 1055, userStatusMode: 0, loggedOutAt: new Date() },
          { where: { userId: userId }, transaction }
        ),
        payload.userLogId ? updateUserLog({
          userLogId: payload.userLogId,
        }, transaction) : Promise.resolve(null),
      ]);

      await transaction.commit();
      return res.status(200).json({
        success: true,
        message: "Logout successful",
      });
    } catch (error: any) {
      await transaction.rollback();
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

const removeOldFcmTokens = async (userId: any, transaction: Transaction) => {
  try {
    const recentUserFcmTokens = await Fcmtoken.findAll({
      attributes: ["id"],
      where: {
        userId: userId,
      },
      limit: 4,
      order: [["id", "DESC"]],
      transaction,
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
        transaction,
      });
    }
  } catch (error) {
    throw error;
  }
};

const createUserLog = async (user: any, payload: any, transaction: Transaction) => {
  try {
    const createdUserLog = await UserLog.create({
      userId: user.dataValues.id,
      ipAddress: payload.ip,
      latitude: payload.mLatitude,
      longitude: payload.mLongitude,
      appVersion: payload.mAppVersion ? payload.mAppVersion : null,
      deviceName: payload.mDeviceName ? payload.mDeviceName : null,
      deviceOs: payload.mDeviceOS ? payload.mDeviceOS : null,
      deviceOsVersion: payload.mDeviceOSversion ? payload.mDeviceOSversion : null,
      deviceTime: payload.mDeviceTime ? payload.mDeviceTime : null,
      deviceFcmToken: payload.mDeviceFcmToken ? payload.mDeviceFcmToken : null,
      callCenterId: user.dataValues.callCenterId ? user.dataValues.callCenterId : null,
      loginDateTime: new Date(),
    }, { transaction });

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

const updateUserLog = async (payload: any, transaction: Transaction) => {
  try {
    await UserLog.update(
      { logoutDateTime: new Date() },
      {
        where: {
          id: payload.userLogId,
        },
        transaction,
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

const buddyAppController = new BuddyAppController();
export default buddyAppController;