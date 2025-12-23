import { Request, Response } from "express";
import {
  Permission,
  PermissionRole,
  Role,
  User,
  UserClient,
  UserSkills,
} from "../database/models/index";
import { Op, Sequelize } from "sequelize";
import utils from "../lib/utils";
import { Validator } from "node-input-validator";
import {
  generateXLSXAndXLSExport,
  generateCSVExport,
} from "../middleware/excelMiddleware";
import xlsx from "xlsx";
import axios from "axios";
import moment, { MomentInput } from "moment-timezone";
import RequestValidator from "../lib/requestValidator";
import { sequelize } from "../database/database";
const config = require("../config/config.json");
import fs from "fs";

//Master Data
const masterService = `${config.MasterService.host}:${config.MasterService.port}/${config.MasterService.version}/${config.MasterService.serviceAccess.master}`;
const endpoint = config.MasterService.endpoint;

const handleLanguages = async (
  languages: any,
  userId: any,
  transaction: any,
  from: any
) => {
  if (!transaction && from == "import") {
    transaction = await sequelize.transaction();
  }
  try {
    let newRecordsCreated: any = 0;
    let existingRecordsUpdated: any = 0;
    let existingUserSkills: any = await UserSkills.findAll({
      where: { userId: userId },
      transaction: transaction,
    });

    // While editing, deleted user skills will be removed
    if (existingUserSkills && existingUserSkills.length > 0) {
      for (let existingUserSkill of existingUserSkills) {
        let userSkill: any = languages.find(
          (language: any) =>
            language.languageId === existingUserSkill.languageId
        );
        if (!userSkill) {
          await UserSkills.destroy({
            where: {
              languageId: existingUserSkill.languageId,
              userId: userId,
            },
            transaction: transaction,
          });
        }
      }
    }

    // Add/Update the User Skills
    for (let lang of languages) {
      let userSkill: any = await UserSkills.findOne({
        where: { languageId: lang.languageId, userId: userId },
        transaction: transaction,
      });
      if (userSkill) {
        await UserSkills.update(
          {
            languageSpoken: lang.languageSpoken,
            skillLevel: lang.skillLevel,
            isPrimaryLanguage: lang.isPrimaryLanguage,
            languageId: lang.languageId,
          },
          {
            where: { languageId: lang.languageId, userId: userId },
            transaction: transaction,
          }
        );
        existingRecordsUpdated += 1;
      } else {
        await UserSkills.create(
          {
            languageId: lang.languageId,
            languageSpoken: lang.languageSpoken,
            skillLevel: lang.skillLevel,
            userId: userId,
            isPrimaryLanguage: lang.isPrimaryLanguage,
          },
          { transaction: transaction }
        );
        newRecordsCreated += 1;
      }
    }
    if (from == "import") await transaction.commit();
    return {
      newRecordsCreated,
      existingRecordsUpdated,
    };
  } catch (error: any) {
    if (from == "import") await transaction.rollback();
    throw error;
  }
};
class UserMasterController {
  private static defaultLimit: any = 10;
  private static defaultOffset: any = 0;

  constructor() {}

  getList = async (req: any, res: any) => {
    try {
      const { limit, offset, search, apiType, roleId } = req.query;

      // Set default values if parameters are not provided or are invalid
      const where: any = {};

      if (roleId) {
        where.roleId = roleId;
      }

      let users: any;

      if (apiType == "dropdown") {
        // Check if a search query is provided
        if (search !== undefined) {
          where[Op.or] = [
            { code: { [Op.like]: `%${search}%` } },
            { name: { [Op.like]: `%${search}%` } },
          ];
        }

        users = await User.findAll({
          where,
          attributes: ["id", "name", "code"],
          order: [["id", "asc"]],
        });

        if (users.length === 0) {
          return res.status(200).json({
            success: false,
            error: "No data found",
          });
        }
      } else {
        // Check if a search query is provided
        if (search !== undefined) {
          where[Op.or] = [
            { code: { [Op.like]: `%${search}%` } },
            { name: { [Op.like]: `%${search}%` } },
            { userName: { [Op.like]: `%${search}%` } },
            { mobileNumber: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } },
            Sequelize.literal(`role.name LIKE "%${search}%"`),
            Sequelize.literal(
              `( IF (user.deletedAt IS NULL, 'Active', 'Inactive') LIKE "%${search}%" )`
            ),
          ];
        }

        // EXCEPT DEALER, ASP AND ASP MECHANICS
        where.userTypeId = {
          [Op.or]: [{ [Op.is]: null }, { [Op.eq]: 141 }],
        };

        // Limitation value setup
        let limitValue: number = UserMasterController.defaultLimit;

        if (limit !== undefined) {
          const parsedLimit = parseInt(limit as string);
          if (!isNaN(parsedLimit) && Number.isInteger(parsedLimit)) {
            limitValue = parsedLimit;
          }
        }

        // Offset value config
        let offsetValue: number = UserMasterController.defaultOffset;

        if (offset !== undefined) {
          const parsedOffset = parseInt(offset as string);
          if (!isNaN(parsedOffset) && Number.isInteger(parsedOffset)) {
            offsetValue = parsedOffset;
          }
        }

        users = await User.findAndCountAll({
          where,
          attributes: [
            "id",
            "code",
            "name",
            "userName",
            "mobileNumber",
            "email",
            "profileName",
            [Sequelize.literal("( SELECT role.name)"), "roleName"],
            [
              Sequelize.literal(
                "( SELECT DATE_FORMAT(user.createdAt,'%d/%m/%Y %h:%i %p') )"
              ),
              "createdAt",
            ],
            [
              Sequelize.literal(
                "( SELECT DATE_FORMAT(lastLoginDateTime,'%d/%m/%Y %h:%i %p') )"
              ),
              "lastLoginDateTime",
            ],
            [
              Sequelize.literal(
                "(SELECT count(userClients.id) FROM userClients WHERE userClients.userId = `user`.`id`)"
              ),
              "userClientCount",
            ],
            [
              Sequelize.literal(
                "( SELECT IF (user.deletedAt IS NULL, 'Active', 'Inactive') )"
              ),
              "status",
            ],
            [
              Sequelize.literal(
                "( SELECT DATE_FORMAT(user.deletedAt,'%d/%m/%Y %h:%i %p') )"
              ),
              "inActiveDate",
            ],
          ],
          include: [
            {
              model: Role,
              attributes: ["name"],
              required: true,
            },
          ],
          order: [["id", "desc"]],
          limit: limitValue,
          offset: offsetValue,
          paranoid: false,
        });

        if (users.count === 0) {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Users fetched successfully",
        data: users,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  getFormData = async (req: Request, res: Response) => {
    try {
      const { userId } = req.query;
      let userData = null;
      let clientIds: any = [];
      let languages: any = [];

      const [roles, clientsAndUserAgentLevels]: any = await Promise.all([
        Role.findAll({
          where: {
            id: {
              [Op.notIn]: [2, 4, 5], //EXCEPT DEALER,ASP, AND ASP MECHANIC
            },
          },
          attributes: ["id", "name"],
          order: [["id", "asc"]],
        }),

        //CLIENTS AND USER AGENT LEVELS
        axios.post(`${masterService}/${endpoint.getMasterDetails}`, {
          getAllClients: true,
          getAllUserAgentLevels: true,
        }),
      ]);

      let clients: any = null;
      // if (clientMasterResponse.data && clientMasterResponse.data.success) {
      //   clients = clientMasterResponse.data.data;
      // }

      let agentLevels = [];
      if (
        clientsAndUserAgentLevels.data &&
        clientsAndUserAgentLevels.data.success
      ) {
        agentLevels = clientsAndUserAgentLevels.data.data.allUserAgentLevels;

        if (clientsAndUserAgentLevels.data.data.allClients) {
          clients = clientsAndUserAgentLevels.data.data.allClients.filter(
            (allClients: any) => allClients.deletedAt == null
          );
        }
      }

      if (userId) {
        const userExists: any = await User.findOne({
          where: {
            id: userId,
          },
          attributes: [
            "id",
            "roleId",
            "name",
            "code",
            "userName",
            "mobileNumber",
            "email",
            "profileName",
            "callCenterId",
            "address",
            // "cityId",
            "levelId",
            "replacementUserId",
            "tlId",
            "smeUserId",
            "deletedAt",
          ],
          include: {
            model: User,
            as: "replacementUser",
            attributes: ["id", "name", "code"],
          },
          paranoid: false,
        });

        if (!userExists) {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }

        //USER CITY DETAILS
        // userExists.dataValues.cityData = null;
        // if (userExists.dataValues.cityId) {
        //   const userCityDetail = await utils.getCityDetail(
        //     userExists.dataValues.cityId
        //   );
        //   if (userCityDetail.data && userCityDetail.data.success) {
        //     userExists.dataValues.cityData = userCityDetail.data.data;
        //   }
        // }

        //IF USER ROLE ZONAL MANAGER THEN GET REGIONAL MANAGERS
        let serviceRmUserDetails = null;
        if (
          userExists.dataValues.roleId &&
          userExists.dataValues.roleId == 11
        ) {
          serviceRmUserDetails = await User.findAll({
            attributes: ["id", "code", "name"],
            where: {
              serviceZmId: userExists.dataValues.id,
            },
          });
        }

        //IF USER ROLE NATIONAL MANAGER THEN GET ZONAL MANAGERS
        let serviceZmUserDetails = null;
        if (
          userExists.dataValues.roleId &&
          userExists.dataValues.roleId == 12
        ) {
          serviceZmUserDetails = await User.findAll({
            attributes: ["id", "code", "name"],
            where: {
              serviceNmId: userExists.dataValues.id,
            },
          });
        }
        userExists.dataValues.serviceRmUserDetails = serviceRmUserDetails;
        userExists.dataValues.serviceZmUserDetails = serviceZmUserDetails;

        userData = userExists;

        //USER CLIENTS
        const userClients: any = await UserClient.findAll({
          where: {
            userId: userId,
          },
          attributes: ["id", "clientId"],
          paranoid: false,
        });
        if (userClients.length > 0) {
          clientIds = userClients.map((userClient: any) => {
            if (clients.length > 0) {
              const clientVal = clients.find(
                (client: any) => client.id == userClient.dataValues.clientId
              );
              return {
                id: userClient.dataValues.clientId,
                name: clientVal?.name || null,
              };
            } else {
              return {
                id: userClient.dataValues.clientId,
                name: null,
              };
            }
          });
        }

        languages = await UserSkills.findAll({
          where: { userId: userId },
          attributes: [
            "languageSpoken",
            "languageId",
            "isPrimaryLanguage",
            "skillLevel",
          ],
        });
      }

      let user = null;
      if (userData) {
        user = {
          ...userData.dataValues,
          clientIds: clientIds,
          status: userData.dataValues.deletedAt ? 0 : 1,
          languages,
        };
      }

      const data = {
        extras: {
          roles,
          clients,
          agentLevels,
        },
        user: user,
      };
      return res.status(200).json({
        success: true,
        data: data,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  saveAndUpdate = async (req: Request, res: Response) => {
    return save(req, res);
  };

  updateStatus = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        status: "required|numeric",
        userIds: "required|array",
        "userIds.*": "required",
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

      const { userIds, status, updatedById, deletedById } = payload;
      if (userIds.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Please select atleast one user",
        });
      }

      //Inactive
      let deletedAt = null;
      if (status == 0) {
        deletedAt = new Date();
      }

      for (const userId of userIds) {
        const userExists = await User.findOne({
          where: {
            id: userId,
          },
          paranoid: false,
        });
        if (!userExists) {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }

        await User.update(
          {
            updatedById,
            deletedById,
            deletedAt,
          },
          {
            where: {
              id: userId,
            },
            paranoid: false,
          }
        );
      }

      return res.status(200).json({
        success: true,
        message: "User status updated successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        userIds: "required|array",
        "userIds.*": "required",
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

      const { userIds } = payload;
      if (userIds.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Please select atleast one user",
        });
      }

      for (const userId of userIds) {
        const userExists = await User.findOne({
          where: {
            id: userId,
          },
          paranoid: false,
        });
        if (!userExists) {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }

        await User.destroy({
          where: {
            id: userId,
          },
          force: true,
        });
      }

      return res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  //GET ENTITY USER - FOR MASTER FORM DATA
  getEntityUser = async (req: any, res: any) => {
    try {
      const { userTypeId, entityId } = req.query;
      const entityUser = await User.findOne({
        where: {
          userTypeId: userTypeId,
          entityId: entityId,
        },
        paranoid: false,
      });
      if (!entityUser) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: entityUser,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  //GET ENTITY USER - SAVE ASPS DRIVER
  getEntityUserByWherClause = async (req: any, res: any) => {
    try {
      const whereClause = req.body;
      const entityUser = await User.findOne({
        where: whereClause,
        paranoid: false,
      });
      if (!entityUser) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: entityUser,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  //GET ENTITY USER - FOR MASTER FORM DATA
  getAllEntityUsers = async (req: any, res: any) => {
    try {
      const { userTypeId, entityIds } = req.body;
      const entityUsers = await User.findAll({
        where: {
          userTypeId: userTypeId,
          entityId: {
            [Op.in]: entityIds,
          },
        },
        attributes: ["id"],
        paranoid: false,
      });
      if (entityUsers.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Users not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: entityUsers,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  //User Import;
  public async userImport(req: Request, res: Response) {
    try {
      const inData = req.body.jsonDataArray;
      const errorData = [];
      const errorOutData = [];
      let newRecordsCreated = 0;
      let existingRecordsUpdated = 0;

      //GET ALL CALL CENTER AND CLIENT DETAILS
      const getMasterDetails = await axios.post(
        `${masterService}/${endpoint.getMasterDetails}`,
        {
          getAllCallCenters: true,
          getAllClients: true,
          getAllUserAgentLevels: true,
          getImportConfiguration: 1093, //USER
        }
      );

      let allCallCenterDetails = [];
      let allClientDetails = [];
      let allUserAgentLevels = [];
      let importConfiguration = [];
      if (getMasterDetails.data && getMasterDetails.data.success) {
        allCallCenterDetails = getMasterDetails.data.data.allCallCenters;
        allClientDetails = getMasterDetails.data.data.allClients;
        allUserAgentLevels = getMasterDetails.data.data.allUserAgentLevels;
        importConfiguration = getMasterDetails.data.data.importConfiguration;
      }

      // const importColumns = [
      //   "Name",
      //   "Code",
      //   "Role Name",
      //   "Email",
      //   "Mobile Number",
      //   "User Name",
      //   "Password",
      //   "Change Password",
      //   "Call Center Name",
      //   "Client Names",
      //   "Address",
      //   "RM User Names",
      //   "ZM User Names",
      //   "Replacement User Name",
      //   "Level Name",
      //   "Status",
      // ];

      const importColumnsResponse = await utils.getExcelImportColumns(
        importConfiguration
      );
      if (!importColumnsResponse.success) {
        return res.status(200).json({
          success: false,
          error: importColumnsResponse.error,
        });
      }
      let importColumns: any = importColumnsResponse.data;

      const importValidationResponse = await utils.validateExcelImport({
        sheetDetails: Object.values(inData) ? Object.values(inData)[0] : [],
        importConfiguration: importConfiguration,
      });
      if (!importValidationResponse.success) {
        return res.status(200).json({
          success: false,
          error: importValidationResponse.error,
        });
      }

      for (const data1 of inData) {
        let data2 = data1["data"];
        for (const data3 of data2) {
          importColumns.forEach((importColumn: any) => {
            if (!data3.hasOwnProperty(importColumn)) {
              data3[importColumn] = "";
            }
          });

          let reArrangedUsers: any = {
            Name: data3["Name"] ? String(data3["Name"]) : null,
            Code: data3["Code"] ? String(data3["Code"]) : null,
            "Role Name": data3["Role Name"] ? String(data3["Role Name"]) : null,
            Email: data3["Email"] ? String(data3["Email"]) : null,
            "Mobile Number": data3["Mobile Number"]
              ? String(data3["Mobile Number"])
              : null,
            "User Name": data3["User Name"] ? String(data3["User Name"]) : null,
            Password: data3["Password"] ? String(data3["Password"]) : null,
            "Change Password": data3["Change Password"]
              ? String(data3["Change Password"])
              : null,
            "Call Center Name": data3["Call Center Name"]
              ? String(data3["Call Center Name"])
              : null,
            "Client Names": data3["Client Names"]
              ? String(data3["Client Names"])
              : null,
            Address: data3["Address"] ? String(data3["Address"]) : null,
            "RM User Names": data3["RM User Names"]
              ? String(data3["RM User Names"])
              : null,
            "ZM User Names": data3["ZM User Names"]
              ? String(data3["ZM User Names"])
              : null,
            "Replacement User Name": data3["Replacement User Name"]
              ? String(data3["Replacement User Name"])
              : null,
            "Level Name": data3["Level Name"]
              ? String(data3["Level Name"])
              : null,
            "Team Leader User Name": data3["Team Leader User Name"]
              ? String(data3["Team Leader User Name"])
              : null,
            "SME User Name": data3["SME User Name"]
              ? String(data3["SME User Name"])
              : null,
            Status: data3["Status"] ? String(data3["Status"]) : null,
          };

          const record: any = {};
          const keyMapping: any = {
            roleName: "roleId",
            callCenterName: "callCenterId",
            clientNames: "clientIds",
            rMUserNames: "serviceRmIds",
            zMUserNames: "serviceZmIds",
            replacementUserName: "replacementUserId",
            levelName: "levelId",
            teamLeaderUserName: "teamLeaderId",
            sMEUserName: "smeUserId",
          };
          for (const key in reArrangedUsers) {
            let transformedKey = key
              .replace(/\s+/g, "")
              .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
                index === 0 ? word.toLowerCase() : word.toUpperCase()
              );

            // Check if key has a mapping, use the mapping if available
            transformedKey = keyMapping[transformedKey] || transformedKey;
            record[transformedKey] = reArrangedUsers[key];
          }

          //VALIDATIONS
          const validationErrors = [];
          if (record.mobileNumber && !/^[0-9]{10}$/.test(record.mobileNumber)) {
            validationErrors.push("Invalid mobile number.");
          }

          if (
            record.changePassword &&
            !["Yes", "No"].includes(record.changePassword)
          ) {
            validationErrors.push("Change password value should be Yes or No.");
          }

          if (
            record.status &&
            !["Active", "Inactive"].includes(record.status)
          ) {
            validationErrors.push("Status value should be Active or Inactive.");
          }

          if (validationErrors.length > 0) {
            errorOutData.push({
              ...reArrangedUsers,
              Error: validationErrors.join(", "),
            });
            continue;
          }

          //USER
          let userId = null;
          if (record.userName) {
            const trimmedUserName = record.userName.trim();
            const userAlreadyExists = await User.findOne({
              where: {
                userName: trimmedUserName,
              },
              attributes: ["id"],
              paranoid: false,
            });
            if (userAlreadyExists) {
              userId = userAlreadyExists.dataValues.id;
            }
          }

          //ROLE
          let roleName: any = null;
          if (record.roleId) {
            const trimmedRoleName = record.roleId.trim();
            roleName = await Role.findOne({
              where: {
                name: trimmedRoleName,
              },
              attributes: ["id"],
              paranoid: false,
            });
          }
          const roleId = roleName ? roleName.dataValues.id : 0;

          //GET CALL CENTER ONLY FOR AGENT ROLE
          let callCenterId = null;
          let callCenterName = null;
          if (record.callCenterId && roleId == 3) {
            const trimmedCallCenterName = record.callCenterId.trim();
            const callCenterData = allCallCenterDetails.find(
              (allCallCenterDetail: any) =>
                allCallCenterDetail.name == trimmedCallCenterName
            );

            if (callCenterData) {
              callCenterId = String(callCenterData.id);
            }
            callCenterName = trimmedCallCenterName;
          }

          //GET CLIENT ONLY FOR AGENT ROLE
          let clientIds: any = [];
          let clientNameAndIds: any = [];
          if (record.clientIds && roleId == 3) {
            const trimmedClients = record.clientIds.trim().split(",");
            for (const trimmedClient of trimmedClients) {
              const clientData = allClientDetails.find(
                (allClientDetail: any) => allClientDetail.name == trimmedClient
              );
              if (clientData) {
                clientIds.push(clientData.id);
              }

              clientNameAndIds.push({
                name: trimmedClient,
                id: clientData ? clientData.id : null,
              });
            }
          }

          //GET RM DETAILS ONLY FOR ROLE ZONAL MANAGER
          let serviceRmIds: any = [];
          let serviceRmNameAndIds: any = [];
          if (record.serviceRmIds && roleId == 11) {
            const trimmedRmUserNames = record.serviceRmIds.trim().split(",");

            for (const trimmedRmUserName of trimmedRmUserNames) {
              const rmDetail: any = await User.findOne({
                where: {
                  userName: trimmedRmUserName,
                  roleId: 6, //Service Regional Manager
                },
                attributes: ["id"],
                paranoid: false,
              });
              if (rmDetail) {
                serviceRmIds.push(rmDetail.id);
              }

              serviceRmNameAndIds.push({
                name: trimmedRmUserName,
                id: rmDetail ? rmDetail.id : null,
              });
            }
          }

          //GET ZM DETAIL ONLY FOR ROLE NATIONAL MANAGER
          let serviceZmIds: any = [];
          let serviceZmNameAndIds: any = [];
          if (record.serviceZmIds && roleId == 12) {
            const trimmedZmUserNames = record.serviceZmIds.trim().split(",");

            for (const trimmedZmUserName of trimmedZmUserNames) {
              const zmDetail: any = await User.findOne({
                where: {
                  userName: trimmedZmUserName,
                  roleId: 11, //Zonal Manager
                },
                attributes: ["id"],
                paranoid: false,
              });
              if (zmDetail) {
                serviceZmIds.push(zmDetail.id);
              }

              serviceZmNameAndIds.push({
                name: trimmedZmUserName,
                id: zmDetail ? zmDetail.id : null,
              });
            }
          }

          //GET REPLACEMENT USER ONLY FOR ROLE RM,ZM,NM
          let replacementUserId = null;
          let replacementUserName = null;
          if (
            (roleId == 6 || roleId == 11 || roleId == 12) &&
            record.replacementUserId
          ) {
            const trimmedReplacementUserName = record.replacementUserId.trim();
            const replacementUserDetail: any = await User.findOne({
              where: {
                userName: trimmedReplacementUserName,
              },
              attributes: ["id"],
              paranoid: false,
            });
            if (replacementUserDetail) {
              replacementUserId = replacementUserDetail.id;
            }

            replacementUserName = trimmedReplacementUserName;
          }

          //GET LEVEL ONLY FOR AGENT ROLE
          let levelId = null;
          let levelName = null;
          if (record.levelId && roleId == 3) {
            const trimmedLevelName = record.levelId.trim();
            const levelData = allUserAgentLevels.find(
              (allUserAgentLevel: any) =>
                allUserAgentLevel.name == trimmedLevelName
            );

            if (levelData) {
              levelId = levelData.id;
            }
            levelName = trimmedLevelName;
          }

          //GET TEAM LEADER ONLY FOR AGENT ROLE
          let teamLeaderId = null;
          let teamLeaderUserName = null;
          if (record.teamLeaderId && roleId == 3) {
            const trimmedTeamLeaderUserName = record.teamLeaderId.trim();

            const teamLeaderDetail: any = await User.findOne({
              where: {
                userName: trimmedTeamLeaderUserName,
                roleId: 7, //Team Leader
              },
              attributes: ["id"],
              paranoid: false,
            });
            if (teamLeaderDetail) {
              teamLeaderId = teamLeaderDetail.id;
            }
            teamLeaderUserName = trimmedTeamLeaderUserName;
          }

          //GET SME USER ONLY FOR AGENT ROLE
          let smeUserId = null;
          let smeUserName = null;
          if (record.smeUserId && roleId == 3) {
            const trimmedSmeUserName = record.smeUserId.trim();

            const smeDetail: any = await User.findOne({
              where: {
                userName: trimmedSmeUserName,
                roleId: 14, //SME
              },
              attributes: ["id"],
              paranoid: false,
            });
            if (smeDetail) {
              smeUserId = smeDetail.id;
            }
            smeUserName = trimmedSmeUserName;
          }

          //REQUESTS FOR USER SAVE
          record.userId = userId;
          record.roleId = roleId;
          let trimmedChangePassword = null;
          if (record.changePassword) {
            trimmedChangePassword = record.changePassword.trim();
          }
          record.changePassword =
            trimmedChangePassword &&
            trimmedChangePassword.toLowerCase() === "yes"
              ? 1
              : 0;
          record.callCenterId = callCenterId;
          record.callCenterName = callCenterName;

          record.clientIds = clientIds;
          record.clientNameAndIds = clientNameAndIds;

          record.serviceRmIds = serviceRmIds;
          record.serviceRmNameAndIds = serviceRmNameAndIds;

          record.serviceZmIds = serviceZmIds;
          record.serviceZmNameAndIds = serviceZmNameAndIds;

          record.replacementUserId = replacementUserId;
          record.replacementUserName = replacementUserName;

          record.levelId = levelId;
          record.levelName = levelName;

          record.teamLeaderId = teamLeaderId;
          record.teamLeaderUserName = teamLeaderUserName;

          record.smeUserId = smeUserId;
          record.smeUserName = smeUserName;

          record.authUserId = req.body.authUserId;
          record.createdById = req.body.authUserId;
          record.updatedById = req.body.authUserId;
          record.status =
            record.status && record.status.trim().toLowerCase() === "active"
              ? 1
              : 0;
          const output = await save({}, {}, record);

          if (output.success === false) {
            let errorContent = null;
            if (output.errors && output.errors.length > 0) {
              errorContent = output.errors.join(",");
            } else {
              errorContent = output.error;
            }

            errorData.push({
              ...record,
              error: errorContent,
            });
            errorOutData.push({
              ...reArrangedUsers,
              Error: errorContent,
            });
          } else {
            if (output.message === "User created successfully") {
              newRecordsCreated += 1;
            } else {
              existingRecordsUpdated += 1;
            }
          }
        }
      }

      const successMessage =
        newRecordsCreated > 0 && existingRecordsUpdated > 0
          ? `New user created (${newRecordsCreated} records) and existing user updated (${existingRecordsUpdated} records)`
          : newRecordsCreated > 0
          ? `New user created (${newRecordsCreated} records)`
          : existingRecordsUpdated > 0
          ? `Existing user updated (${existingRecordsUpdated} records)`
          : "No user created or updated";

      //If No Record Have Error Send Respond
      // if (errorData.length <= 0) {
      if (errorOutData.length <= 0) {
        return res.status(200).json({
          success: true,
          message: successMessage,
        });
      }

      //Get Final Data of User
      const userFinalData = errorOutData;

      // Column Filter
      const renamedUserColumnNames = Object.keys(userFinalData[0]);

      //Buffer Making
      const buffer = generateXLSXAndXLSExport(
        userFinalData,
        renamedUserColumnNames,
        "xlsx",
        "User"
      );

      //Set Header;
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      return res.status(200).json({
        success: true,
        message: successMessage,
        errorReportBuffer: buffer,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  //user Export;
  public async userExport(req: Request, res: Response) {
    try {
      const { format, startDate, endDate }: any = req.query;

      if (!format || !["xlsx", "csv", "xls"].includes(format)) {
        return res.status(200).json({
          success: false,
          error: "Invalid or missing export format",
        });
      }

      let where: any = {};
      if (startDate && endDate) {
        const dateFilter = getDateFilter(startDate, endDate);
        where.createdAt = dateFilter;
      }

      const userData: any = await User.findAll({
        where,
        attributes: [
          "id",
          "roleId",
          "userTypeId",
          "code",
          "name",
          "userName",
          "mobileNumber",
          "email",
          "address",
          // "cityId",
          "callCenterId",
          "serviceZmId",
          "serviceNmId",
          "replacementUserId",
          "levelId",
          "tlId",
          "smeUserId",
          "createdAt",
          "deletedAt",
        ],
        paranoid: false,
        include: [
          {
            model: UserClient,
            as: "userClients",
            attributes: ["clientId"],
            paranoid: false,
          },
        ],
      });

      if (!userData || userData.length === 0) {
        return res.status(200).json({
          success: false,
          error: startDate && endDate ? "No record found for the selected date range" : "No record found",
        });
      }

      //Get Final Data of User
      const userFinalData: any = await getUserFinalData(userData);

      // Column Filter
      const renamedUserColumnNames = userFinalData
        ? Object.keys(userFinalData[0])
        : [];

      let buffer;

      if (format === "xlsx" || format === "xls") {
        buffer = generateXLSXAndXLSExport(
          userFinalData,
          renamedUserColumnNames,
          format,
          "User"
        );
        if (format === "xlsx") {
          res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          );
        } else if (format === "xls") {
          res.setHeader("Content-Type", "application/vnd.ms-excel");
        }
      } else if (format === "csv") {
        buffer = generateCSVExport(userFinalData, renamedUserColumnNames);
      } else {
        return res.status(200).json({
          success: false,
          error: "Unsupported export format",
        });
      }

      return res.status(200).json({
        success: true,
        message: `User exported successfully`,
        data: buffer,
        format: format,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
  // get User Objects
  public async getUserObjects(req: Request, res: Response) {
    try {
      const payload = req.body;
      const masterTables = payload.masterTables;
      const tablePrimaryIds = payload.tablePrimaryIds;
      const tableColumns = payload.tableColumns;

      const mastersData = Object();
      const defaultMasters: any = {
        permissionRoles: PermissionRole,
        permissions: Permission,
        roles: Role,
        users: User,
      };
      let tempCases: any = Array.from(new Set(masterTables.user));
      for (const masters of tempCases) {
        if (
          defaultMasters[masters] &&
          tablePrimaryIds[masters] &&
          tablePrimaryIds[masters].length > 0
        ) {
          let modelValue = await defaultMasters[masters].findAll({
            where: { id: tablePrimaryIds[masters] },
            attributes: tableColumns[masters],
          });
          mastersData[masters] = modelValue;
        }
      }

      const userTableValues = Object();
      for (const masters in mastersData) {
        const usersObject = mastersData[masters].reduce(
          (accumulator: any, user: any) => {
            accumulator[user.id] = user.dataValues;
            return accumulator;
          },
          {}
        );
        userTableValues[masters] = usersObject;
      }

      return res.status(200).json({
        success: true,
        data: userTableValues,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  //USED IN USER MASTER FOR ZONAL MANAGER AND REGIONAL MANAGER LIST
  public async getUsersByRole(req: Request, res: Response) {
    try {
      const payload = req.body;
      const validatorRules = {
        roleId: "required|numeric",
        userId: "numeric",
        search: "string",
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

      const where: any = {};
      where.roleId = payload.roleId;

      if (payload.userId) {
        //VALUE WILL COME AT USER EDIT CASE
        where.id = {
          [Op.ne]: payload.userId,
        };
      }

      if (payload.search) {
        //FOR USER SEARCH
        where[Op.or] = [
          { code: { [Op.like]: `%${payload.search}%` } },
          { name: { [Op.like]: `%${payload.search}%` } },
        ];
      }

      const users = await User.findAll({
        attributes: ["id", "code", "name"],
        where,
      });
      if (users.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Users not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  getUserClients = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        userId: "required|numeric",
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

      //USER
      const userExists = await User.findOne({
        where: {
          id: payload.userId,
        },
        paranoid: false,
        attributes: ["id", "roleId"],
      });
      if (!userExists) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      //USER CLIENTS
      let clientIds: any = [];
      const userClients = await UserClient.findAll({
        where: { userId: payload.userId },
        attributes: ["id", "clientId"],
      });
      if (userClients.length > 0) {
        clientIds = userClients.map(
          (userClient: any) => userClient.dataValues.clientId
        );
      }

      return res.status(200).json({
        success: true,
        user: userExists,
        clientIds: clientIds,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  //USED IN CITY MASTER GET FORM DATA API
  getUsersByRoles = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        roleIds: "required|array",
        "roleIds.*": "required",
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

      const users = await User.findAll({
        attributes: ["id", "name", "code", "roleId"],
        where: {
          roleId: {
            [Op.in]: payload.roleIds,
          },
        },
      });
      if (users.length == 0) {
        return res.status(200).json({
          success: false,
          error: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  //USED FOR REPLACEMENT USER DROPDOWN PURPOSE
  getUsersByManagerRole = async (req: Request, res: Response) => {
    try {
      const payload = req.body;

      const validatorRules = {
        roleId: "required|numeric",
        search: "string",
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

      let where: any = {};
      if (payload.search) {
        where[Op.or] = [
          { code: { [Op.like]: `%${payload.search}%` } },
          { name: { [Op.like]: `%${payload.search}%` } },
        ];
      }

      if (payload.authUserId) {
        where.id = {
          [Op.ne]: payload.authUserId,
        };
      }

      if (payload.roleId == 12) {
        //NM
        where.roleId = {
          [Op.in]: [12],
        };
      } else if (payload.roleId == 11) {
        //ZM
        where.roleId = {
          [Op.in]: [11, 12],
        };
      } else if (payload.roleId == 6) {
        //RM
        where.roleId = {
          [Op.in]: [6, 11, 12],
        };
      } else {
        return res.status(200).json({
          success: false,
          error: "Role is invalid",
        });
      }

      const users = await User.findAll({
        where,
        attributes: ["id", "name"],
        order: [["id", "asc"]],
      });

      if (users.length === 0) {
        return res.status(200).json({
          success: false,
          error: "No data found",
        });
      }

      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  public async userSkillImport(req: any, res: any) {
    try {
      const inData: any[] = req.body.jsonDataArray;
      let errorData: any[] = [];
      // let importColumns = [
      //   "User Name",
      //   "Language Name",
      //   "Rating",
      //   "Is Primary Language",
      // ];

      //GET ALL LANGUAGES AND IMPORT CONFIGURATIONS
      const getMasterDetails = await axios.post(
        `${masterService}/${endpoint.getMasterDetails}`,
        {
          getAllLanguages: true,
          getImportConfiguration: 1124, //USER SKILL
        }
      );

      let allLanguageDetails = [];
      let importConfiguration = [];
      if (getMasterDetails.data && getMasterDetails.data.success) {
        allLanguageDetails = getMasterDetails.data.data.allLanguages;
        importConfiguration = getMasterDetails.data.data.importConfiguration;
      }

      const importColumnsResponse = await utils.getExcelImportColumns(
        importConfiguration
      );
      if (!importColumnsResponse.success) {
        return res.status(200).json({
          success: false,
          error: importColumnsResponse.error,
        });
      }
      let importColumns: any = importColumnsResponse.data;

      const importValidationResponse = await utils.validateExcelImport({
        sheetDetails: Object.values(inData) ? Object.values(inData)[0] : [],
        importConfiguration: importConfiguration,
      });
      if (!importValidationResponse.success) {
        return res.status(200).json({
          success: false,
          error: importValidationResponse.error,
        });
      }

      const sheets = Object.values(inData)[0]
        ? Object.values(inData)[0]["data"]
        : [];
      // let masterLanguages: any = await axios.get(
      //   `${masterService}/${endpoint.getLanguages}?apiType=dropdown`
      // );

      let languages: any = [];
      for (const sheet of sheets) {
        importColumns.forEach((importColumn: any) => {
          if (!sheet.hasOwnProperty(importColumn)) {
            sheet[importColumn] = "";
          }
        });

        // if (sheet["User Name"]) {

        const validationErrors = [];
        if (!sheet["User Name"]) {
          validationErrors.push("User name is required");
        }

        if (!sheet["Language Name"]) {
          validationErrors.push("Language name is required");
        }

        if (!sheet["Is Primary Language"]) {
          validationErrors.push("Is primary language is required");
        }

        if (
          sheet["Is Primary Language"] &&
          !["Yes", "No"].includes(sheet["Is Primary Language"])
        ) {
          validationErrors.push("Is primary language should be Yes or No");
        }

        if (validationErrors.length > 0) {
          errorData.push({
            ...sheet,
            Error: validationErrors.join(", "),
          });
          continue;
        }

        //USER
        const user: any = await User.findOne({
          where: { userName: sheet["User Name"] },
          attributes: ["id", "roleId"],
        });
        if (!user) {
          errorData.push({
            ...sheet,
            Error: "User not found",
          });
          continue;
        }

        if (user.roleId != 3) {
          errorData.push({
            ...sheet,
            Error: "User skill not needed for this user",
          });
          continue;
        }

        //LANGUAGE
        // let language: any = null;
        // if (masterLanguages.data && masterLanguages.data.success) {
        //   language = masterLanguages.data.data.find(
        //     (l: any) => l.name == sheet["Language Name"]
        //   );
        // }

        let language = allLanguageDetails.find(
          (allLanguage: any) => allLanguage.name == sheet["Language Name"]
        );
        if (!language) {
          errorData.push({
            ...sheet,
            Error: "Language not found",
          });
          continue;
        }

        // if (user && language) {
        const record: any = {};
        record.languageId = language.id;
        record.userId = user.id;
        record.languageSpoken = sheet["Language Name"];
        record.isPrimaryLanguage =
          sheet["Is Primary Language"] == "Yes" ? 1 : 0;
        record.skillLevel = sheet["Rating"] ? sheet["Rating"] : 0;
        languages.push(record);
        // } else {
        //   errorData.push({
        //     ...sheet,
        //     Error: "User or Language not found",
        //   });
        // }
        // }
      }
      let groupBy: any = (array: any, key: any) => {
        return array.reduce((result: any, currentItem: any) => {
          const groupKey = currentItem[key];
          if (!result[groupKey]) {
            result[groupKey] = [];
          }
          result[groupKey].push(currentItem);
          return result;
        }, {});
      };

      const groupedUserLanguages = groupBy(languages, "userId");
      // console.log("grouped items", groupedUserLanguages);
      let result: any;

      let newRecordsCreated = 0;
      let existingRecordsUpdated = 0;
      for (let userId in groupedUserLanguages) {
        result = await handleLanguages(
          groupedUserLanguages[userId],
          userId,
          null,
          "import"
        );

        if (result) {
          newRecordsCreated += result.newRecordsCreated;
          existingRecordsUpdated += result.existingRecordsUpdated;
        }
      }

      const successMessage =
        newRecordsCreated > 0 && existingRecordsUpdated > 0
          ? `New User Skill created successfully (${newRecordsCreated} records) and existing User Skill updated (${existingRecordsUpdated} records)`
          : newRecordsCreated > 0
          ? `New User Skill created successfully (${newRecordsCreated} records)`
          : existingRecordsUpdated > 0
          ? `Existing User Skill updated (${existingRecordsUpdated} records)`
          : "No User Skill created or updated";

      if (errorData.length === 0) {
        return res.status(200).json({
          success: true,
          message: successMessage,
        });
      }

      //Error Buffer Generation;
      importColumns.push("Error");

      const buffer = generateXLSXAndXLSExport(
        errorData,
        importColumns,
        "xlsx",
        "User Skills"
      );

      //Set Header;
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      //Respond
      return res.status(200).json({
        success: true,
        message: successMessage,
        errorReportBuffer: buffer,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async userSkillExport(req: any, res: any) {
    try {
      const { format, startDate, endDate }: any = req.query;

      if (!format || !["xlsx", "csv", "xls"].includes(format)) {
        return res.status(200).json({
          success: false,
          error: "Invalid or missing export format",
        });
      }

      let where: any = {};
      if (startDate && endDate) {
        const dateFilter = getDateFilter(startDate, endDate);
        where.createdAt = dateFilter;
      }

      const userSkills: any = await UserSkills.findAll({
        where,
        paranoid: false,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["name"],
            paranoid: false,
          },
        ],
      });

      if (!userSkills || userSkills.length === 0) {
        return res.status(200).json({
          success: false,
          error: "User Skills not found",
        });
      }

      const userFinalData: any = [];

      for (let skill of userSkills) {
        userFinalData.push({
          "User Name": skill.user.name,
          "Is Primary Language": skill.isPrimaryLanguage ? "Yes" : "No",
          "Language Name": skill.languageSpoken,
          Rating: skill.skillLevel,
        });
      }

      // Column Filter
      const renamedUserColumnNames = userFinalData
        ? Object.keys(userFinalData[0])
        : [];

      let buffer;

      if (format === "xlsx" || format === "xls") {
        buffer = generateXLSXAndXLSExport(
          userFinalData,
          renamedUserColumnNames,
          format,
          "User Skill"
        );
        if (format === "xlsx") {
          res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          );
        } else if (format === "xls") {
          res.setHeader("Content-Type", "application/vnd.ms-excel");
        }
      } else if (format === "csv") {
        buffer = generateCSVExport(userFinalData, renamedUserColumnNames);
      } else {
        return res.status(200).json({
          success: false,
          error: "Unsupported export format",
        });
      }

      return res.status(200).json({
        success: true,
        message: `User skill exported successfully`,
        data: buffer,
        format: format,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

//USER SAVE OR UPDATE FUNCTION;
async function save(req: any, res: any, importData?: any) {
  const transaction = await sequelize.transaction();
  try {
    let payload;
    if (importData !== undefined) {
      payload = importData;

      // if (!payload.clients) {
      //   return {
      //     success: false,
      //     error: `Client details is required`,
      //     data: payload,
      //   };
      // }

      //CHECK ALL CLIENT DETAILS ARE AVAILABLE IN CLIENT MASTER
      // if (payload.clients && payload.clients.length > 0) {
      //   for (const clientName of payload.clients) {
      //     const getMasterDetail = await axios.post(
      //       `${masterService}/${endpoint.getMasterDetails}`,
      //       {
      //         clientNames: [clientName],
      //       }
      //     );

      //     if (!getMasterDetail.data.success) {
      //       return {
      //         success: false,
      //         error: `Client (${clientName}) not found`,
      //         data: payload,
      //       };
      //     }
      //   }
      // }
    } else {
      payload = req.body;
    }

    const validatorRules = {
      userId: "numeric",
      roleId: "required|numeric",
      userTypeId: "numeric",
      entityId: "numeric",
      code: "required|string|maxLength:60",
      name: "required|string|minLength:3|maxLength:255",
      mobileNumber: "string|minLength:10|maxLength:10",
      // email: "email",
      userName: "required|string|minLength:3|maxLength:255",
      password: "string",
      callCenterId: "string",
      serviceZmIds: "array",
      serviceRmIds: "array",
      address: "required|string",
      // cityId: "numeric",
      changePassword: "numeric",
      levelId: "nullable",
      status: "required|numeric",
      languages: "array",
      ignorePasswordPattern: "numeric",
    };

    //VALIDATIONS
    const v = new Validator(payload, validatorRules);
    const matched = await v.check();
    if (!matched) {
      const errors: any = [];
      Object.keys(validatorRules).forEach((key) => {
        if (v.errors[key]) {
          errors.push(v.errors[key].message);
        }
      });
      await transaction.rollback();
      if (importData !== undefined) {
        return {
          success: false,
          errors: errors,
          data: payload,
        };
      } else {
        return res.status(200).json({
          success: false,
          errors: errors,
        });
      }
    }

    const ignoreEmailFormat = payload?.ignoreEmailFormat == 1 ? true : false;
    if (
      !ignoreEmailFormat &&
      payload.email &&
      !utils.validateEmail(payload.email)
    ) {
      await transaction.rollback();
      if (importData !== undefined) {
        return {
          success: false,
          error: "Invalid email address",
          data: payload,
        };
      } else {
        return res.status(200).json({
          success: false,
          error: "Invalid email address",
        });
      }
    }

    let {
      userId,
      userTypeId,
      entityId,
      email,
      changePassword,
      password,
      callCenterId,
      // cityId,
      serviceZmIds,
      serviceRmIds,
      replacementUserId,
      languages,
      levelId,
      teamLeaderId,
      smeUserId,
      mobileNumber,
      ...inputData
    } = payload;

    const role = await Role.findOne({
      where: {
        id: inputData.roleId,
      },
    });
    if (!role) {
      await transaction.rollback();
      if (importData !== undefined) {
        return {
          success: false,
          error: "Role not found",
          data: payload,
        };
      } else {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }
    }

    //CALL CENTER VALIDAITON FOR USER IMPORT
    // if (importData && importData.callCenterName) {
    //   const masterServiceResponse: any = await axios.post(
    //     `${masterService}/callCenters/${endpoint.callCenters.getCallCenterByName}`,
    //     { name: importData.callCenterName }
    //   );
    //   if (!masterServiceResponse.data.success) {
    //     return {
    //       success: false,
    //       error: masterServiceResponse.data.errors
    //         ? masterServiceResponse.data.errors.join(",")
    //         : masterServiceResponse.data.error,
    //       data: payload,
    //     };
    //   }
    // }

    //CALL CENTER VALIDATION FOR USER IMPORT
    if (importData && payload.callCenterName && !payload.callCenterId) {
      await transaction.rollback();
      return {
        success: false,
        error: "Call center not found",
        data: payload,
      };
    }

    //TEAM LEADER VALIDATION FOR USER IMPORT
    if (importData && payload.teamLeaderUserName && !payload.teamLeaderId) {
      await transaction.rollback();
      return {
        success: false,
        error: "Team leader not found",
        data: payload,
      };
    }

    //SME LEADER VALIDATION FOR USER IMPORT
    if (importData && payload.smeUserName && !payload.smeUserId) {
      await transaction.rollback();
      return {
        success: false,
        error: "SME not found",
        data: payload,
      };
    }

    //AGENT
    let userTypeIdVal = userTypeId;
    if (inputData.roleId == 3) {
      userTypeIdVal = 141; //AGENT

      //IF AGENT ROLE THEN CALL CENTER IS REQUIRED
      if (!payload.callCenterId) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Call center not found",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Call center not found",
          });
        }
      }

      //IF AGENT ROLE THEN VALIDATE CLIENT DETAILS ONLY FOR IMPORT
      if (
        importData &&
        payload.clientNameAndIds &&
        payload.clientNameAndIds.length > 0
      ) {
        for (const clientNameAndId of payload.clientNameAndIds) {
          if (clientNameAndId.name && !clientNameAndId.id) {
            await transaction.rollback();
            return {
              success: false,
              error: `Client (${clientNameAndId.name}) not found`,
              data: payload,
            };
          }
        }
      }

      //IF AGENT ROLE THEN CLIENTS IS REQUIRED
      if (
        !payload.clientIds ||
        (payload.clientIds && payload.clientIds.length == 0)
      ) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Clients not found",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Clients not found",
          });
        }
      }

      //IF AGENT ROLE THEN LEVEL IS REQUIRED
      if (!levelId) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Level not found",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Level not found",
          });
        }
      }

      //IF AGENT ROLE THEN TEAM LEADER IS REQUIRED
      if (!payload.teamLeaderId) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Team leader not found",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Team leader not found",
          });
        }
      }

      //IF AGENT ROLE THEN SME IS REQUIRED
      // if (!payload.smeUserId) {
      //   await transaction.rollback();
      //   if (importData) {
      //     return {
      //       success: false,
      //       error: "SME not found",
      //       data: payload,
      //     };
      //   } else {
      //     return res.status(200).json({
      //       success: false,
      //       error: "SME not found",
      //     });
      //   }
      // }
    } else {
      //IF OTHER ROLES THEN MOBILE NUMBER IS REQUIRED
      if (!mobileNumber) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Mobile number is required",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Mobile number is required",
          });
        }
      }

      //EXCEPT ASP & ASP MECHANIC ROLES, EMAIL IS REQUIRED
      if (inputData.roleId != 4 && inputData.roleId != 5 && !email) {
        await transaction.rollback();
        if (importData) {
          return {
            success: false,
            error: "Email is required",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Email is required",
          });
        }
      }
    }

    if (importData) {
      //CLIENT VALIDATION FOR USER IMPORT
      // if (payload.clientNameAndIds && payload.clientNameAndIds.length > 0) {
      //   for (const clientNameAndId of payload.clientNameAndIds) {
      //     if (clientNameAndId.name && !clientNameAndId.id) {
      //       return {
      //         success: false,
      //         error: `Client (${clientNameAndId.name}) not found`,
      //         data: payload,
      //       };
      //     }
      //   }
      // }

      //SERVICE RM VALIDATION FOR USER IMPORT
      if (
        inputData.roleId == 11 &&
        payload.serviceRmNameAndIds &&
        payload.serviceRmNameAndIds.length > 0
      ) {
        for (const serviceRmNameAndId of payload.serviceRmNameAndIds) {
          if (serviceRmNameAndId.name && !serviceRmNameAndId.id) {
            await transaction.rollback();
            return {
              success: false,
              error: `Service regional manager (${serviceRmNameAndId.name}) not found`,
              data: payload,
            };
          }
        }
      }

      //IF ZONAL MANAGER ROLE THEN REGIONAL MANAGERS ARE REQUIRED
      if (inputData.roleId == 11 && payload.serviceRmNameAndIds.length == 0) {
        await transaction.rollback();
        return {
          success: false,
          error: "Regional managers not found",
          data: payload,
        };
      }

      //SERVICE ZM VALIDATION FOR USER IMPORT
      if (
        inputData.roleId == 12 &&
        payload.serviceZmNameAndIds &&
        payload.serviceZmNameAndIds.length > 0
      ) {
        for (const serviceZmNameAndId of payload.serviceZmNameAndIds) {
          if (serviceZmNameAndId.name && !serviceZmNameAndId.id) {
            await transaction.rollback();
            return {
              success: false,
              error: `Service zonal manager (${serviceZmNameAndId.name}) not found`,
              data: payload,
            };
          }
        }
      }

      //IF NATIONAL MANAGER ROLE THEN ZONAL MANAGERS ARE REQUIRED
      if (inputData.roleId == 12 && payload.serviceZmNameAndIds.length == 0) {
        await transaction.rollback();
        return {
          success: false,
          error: "Zonal managers not found",
          data: payload,
        };
      }

      //REPLACEMENT USER VALIDATION FOR USER IMPORT
      if (payload.replacementUserName && !payload.replacementUserId) {
        await transaction.rollback();
        return {
          success: false,
          error: `Replacement user (${payload.replacementUserName}) not found`,
          data: payload,
        };
      }

      //LEVEL VALIDATION FOR USER IMPORT
      if (payload.levelName && !payload.levelId) {
        await transaction.rollback();
        return {
          success: false,
          error: `Level (${payload.levelName}) not found`,
          data: payload,
        };
      }
    }

    //DATA PROCESS
    let deletedAt = null;
    //INACTIVE
    if (parseInt(inputData.status) == 0) {
      deletedAt = new Date();
    }

    const ignorePasswordPattern =
      inputData?.ignorePasswordPattern == 1 ? true : false;
    let userData: any;
    if (userId) {
      const user = await User.findOne({
        attributes: ["id", "tokenVersion"],
        where: {
          id: userId,
        },
        paranoid: false,
        transaction: transaction,
      });
      if (!user) {
        await transaction.rollback();
        if (importData !== undefined) {
          return {
            success: false,
            error: "User not found",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "User not found",
          });
        }
      }

      const usernameAlreadyExists = await User.findOne({
        where: {
          userName: inputData.userName,
          id: {
            [Op.ne]: userId,
          },
        },
        attributes: ["id"],
        paranoid: false,
        transaction: transaction,
      });
      if (usernameAlreadyExists) {
        await transaction.rollback();
        if (importData !== undefined) {
          return {
            success: false,
            error: "Username is already taken",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Username is already taken",
          });
        }
      }

      //IF CHANGED PASSWORD
      if (parseInt(changePassword) == 1) {
        if (!password) {
          await transaction.rollback();
          if (importData !== undefined) {
            return {
              success: false,
              error: "Password is required",
              data: payload,
            };
          } else {
            return res.status(200).json({
              success: false,
              error: "Password is required",
            });
          }
        }

        //PASSWORD VALIDATION
        if (
          !ignorePasswordPattern &&
          !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(password)
        ) {
          await transaction.rollback();
          if (importData) {
            return {
              success: false,
              error:
                "Password must be at least 12 characters long and include at least one uppercase letter, one lowercase letter, and one special character",
              data: payload,
            };
          } else {
            return res.status(200).json({
              success: false,
              error:
                "Password must be at least 12 characters long and include at least one uppercase letter, one lowercase letter, and one special character",
            });
          }
        }

        const saltHash = utils.genPassword(password);
        userData = {
          ...inputData,
          userTypeId: userTypeIdVal ? userTypeIdVal : null,
          entityId: entityId ? entityId : null,
          email: email ? email : null,
          password: saltHash.hash,
          passwordUpdatedAt: new Date(),
          passwordExpiredAt: utils.setPasswordExpiration(role.dataValues.id),
          salt: saltHash.salt,
          isNewUser: 1,
          callCenterId: callCenterId ? callCenterId : null,
          levelId: levelId ? levelId : null,
          replacementUserId: replacementUserId ? replacementUserId : null,
          // cityId: cityId ? cityId : null,
          tlId: teamLeaderId ? teamLeaderId : null,
          smeUserId: smeUserId ? smeUserId : null,
          mobileNumber: mobileNumber ? mobileNumber : null,
          deletedAt: deletedAt,
          tokenVersion: user.dataValues.tokenVersion + 1,
        };
      } else {
        userData = {
          ...inputData,
          userTypeId: userTypeIdVal ? userTypeIdVal : null,
          entityId: entityId ? entityId : null,
          email: email ? email : null,
          callCenterId: callCenterId ? callCenterId : null,
          levelId: levelId ? levelId : null,
          replacementUserId: replacementUserId ? replacementUserId : null,
          // cityId: cityId ? cityId : null,
          tlId: teamLeaderId ? teamLeaderId : null,
          smeUserId: smeUserId ? smeUserId : null,
          mobileNumber: mobileNumber ? mobileNumber : null,
          deletedAt: deletedAt,
        };
      }
    } else {
      const usernameAlreadyExists = await User.findOne({
        where: {
          userName: inputData.userName,
        },
        attributes: ["id"],
        paranoid: false,
        transaction: transaction,
      });
      if (usernameAlreadyExists) {
        await transaction.rollback();
        if (importData !== undefined) {
          return {
            success: false,
            error: "Username is already taken",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Username is already taken",
          });
        }
      }

      if (!password) {
        await transaction.rollback();
        if (importData !== undefined) {
          return {
            success: false,
            error: "Password is required",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error: "Password is required",
          });
        }
      }

      //PASSWORD VALIDATION FOR IMPORT
      if (
        !ignorePasswordPattern &&
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{12,}$/.test(password)
      ) {
        await transaction.rollback();
        if (importData !== undefined) {
          return {
            success: false,
            error:
              "Password must be at least 12 characters long and include at least one uppercase letter, one lowercase letter, and one special character.",
            data: payload,
          };
        } else {
          return res.status(200).json({
            success: false,
            error:
              "Password must be at least 12 characters long and include at least one uppercase letter, one lowercase letter, and one special character.",
          });
        }
      }

      const saltHash = utils.genPassword(password);
      userData = {
        ...inputData,
        userTypeId: userTypeIdVal ? userTypeIdVal : null,
        entityId: entityId ? entityId : null,
        email: email ? email : null,
        password: saltHash.hash,
        passwordUpdatedAt: new Date(),
        passwordExpiredAt: utils.setPasswordExpiration(role.dataValues.id),
        salt: saltHash.salt,
        isNewUser: 1,
        callCenterId: callCenterId ? callCenterId : null,
        levelId: levelId ? levelId : null,
        replacementUserId: replacementUserId ? replacementUserId : null,
        tlId: teamLeaderId ? teamLeaderId : null,
        smeUserId: smeUserId ? smeUserId : null,
        // cityId: cityId ? cityId : null,
        mobileNumber: mobileNumber ? mobileNumber : null,
        deletedAt: deletedAt,
      };
    }

    let message = null;
    let savedUserId = null;
    if (userId) {
      await User.update(userData, {
        where: {
          id: userId,
        },
        paranoid: false,
        transaction: transaction,
      });
      message = "User updated successfully";
      savedUserId = userId;
    } else {
      const newUser = await User.create(userData, {
        transaction: transaction,
      });
      message = "User created successfully";
      savedUserId = newUser.dataValues.id;
    }

    if (languages?.length) {
      languages = languages.map((l: any) => JSON.parse(l));
    }

    // Languages
    if (languages?.length) {
      await handleLanguages(languages, savedUserId, transaction, "save");
    }

    //UPDATE SERVICE NM AS NULL FOR THE USERS WHO IS HAVING THE CURRENT USER AS A REPORTING NM
    await User.update(
      {
        serviceNmId: null,
      },
      {
        where: {
          serviceNmId: savedUserId,
        },
        paranoid: false,
        transaction: transaction,
      }
    );

    //SAVE SERVICE ZM REPORTING TO NM
    if (serviceZmIds && serviceZmIds.length > 0 && role.dataValues.id == 12) {
      for (const serviceZmId of serviceZmIds) {
        const zmUser = await User.findOne({
          attributes: ["id", "name", "serviceNmId"],
          where: {
            id: serviceZmId,
          },
          paranoid: false,
          transaction: transaction,
        });

        if (
          zmUser &&
          zmUser.dataValues.serviceNmId &&
          zmUser.dataValues.serviceNmId != savedUserId
        ) {
          await transaction.rollback();
          if (importData !== undefined) {
            return {
              success: false,
              error: `Service Zonal Manager (' ${zmUser.dataValues.name} ') already assigned to another Service National Manager`,
              data: payload,
            };
          } else {
            return res.status(200).json({
              success: false,
              error: `Service Zonal Manager (' ${zmUser.dataValues.name} ') already assigned to another Service National Manager`,
            });
          }
        }

        await User.update(
          {
            serviceNmId: savedUserId,
          },
          {
            where: {
              id: serviceZmId,
            },
            paranoid: false,
            transaction: transaction,
          }
        );
      }
    }

    //UPDATE SERVICE ZM AS NULL FOR THE USERS WHO IS HAVING THE CURRENT USER AS A REPORTING ZM
    await User.update(
      {
        serviceZmId: null,
      },
      {
        where: {
          serviceZmId: savedUserId,
        },
        paranoid: false,
        transaction: transaction,
      }
    );

    //SAVE SERVICE RM REPORTING TO - ZM
    if (serviceRmIds && serviceRmIds.length > 0 && role.dataValues.id == 11) {
      for (const serviceRmId of serviceRmIds) {
        const rmUser = await User.findOne({
          attributes: ["id", "name", "serviceZmId"],
          where: {
            id: serviceRmId,
          },
          paranoid: false,
          transaction: transaction,
        });

        if (
          rmUser &&
          rmUser.dataValues.serviceZmId &&
          rmUser.dataValues.serviceZmId != savedUserId
        ) {
          await transaction.rollback();
          if (importData !== undefined) {
            return {
              success: false,
              error: `Service Regional Manager (' ${rmUser.dataValues.name} ') already assigned to another Service Zonal Manager`,
              data: payload,
            };
          } else {
            return res.status(200).json({
              success: false,
              error: `Service Regional Manager (' ${rmUser.dataValues.name} ') already assigned to another Service Zonal Manager`,
            });
          }
        }

        await User.update(
          {
            serviceZmId: savedUserId,
          },
          {
            where: {
              id: serviceRmId,
            },
            paranoid: false,
            transaction: transaction,
          }
        );
      }
    }

    //EXISTING USER CLIENTS
    const existingUserClients = await UserClient.findAll({
      where: { userId: savedUserId },
      attributes: ["id", "clientId"],
      paranoid: false,
      transaction: transaction,
    });

    //CHECK EXISTING(DATABASE) USER CLIENTS EXIST IN THE GIVEN(FORM OR UPLOAD) USER CLIENTS. IF NOT DELETE IT.
    if (existingUserClients.length > 0) {
      for (const existingUserClient of existingUserClients) {
        let removeExistingUserClient = false;
        if (inputData.clientIds && inputData.clientIds.length > 0) {
          const existingUserClientExists = inputData.clientIds.find(
            (givenUserClient: any) =>
              givenUserClient == existingUserClient.dataValues.clientId
          );

          //NOT EXIST THEN REMOVE EXISTING USER CLIENT
          if (!existingUserClientExists) {
            removeExistingUserClient = true;
          }
        } else {
          //IF THERE IS NO CLIENTS FROM FORM THEN REMOVE EXISTING USER CLIENT
          removeExistingUserClient = true;
        }

        if (removeExistingUserClient) {
          await UserClient.destroy({
            where: {
              id: existingUserClient.dataValues.id,
            },
            force: true,
            transaction: transaction,
          });
        }
      }
    }

    //SAVE USER CLIENT
    if (inputData.clientIds && inputData.clientIds.length > 0) {
      for (const clientId of inputData.clientIds) {
        const checkUserClientAlreadyExists = await UserClient.findOne({
          where: {
            userId: savedUserId,
            clientId: clientId,
          },
          paranoid: false,
          transaction: transaction,
        });
        if (!checkUserClientAlreadyExists) {
          await UserClient.create(
            {
              userId: savedUserId,
              clientId: clientId,
            },
            {
              transaction: transaction,
            }
          );
        }
      }
    }

    await transaction.commit();
    if (importData !== undefined) {
      return {
        success: true,
        message: message,
      };
    } else {
      return res.status(200).json({
        success: true,
        message: message,
      });
    }
  } catch (error: any) {
    await transaction.rollback();
    if (importData !== undefined) {
      return {
        success: false,
        error: error.message,
        data: importData,
      };
    } else {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

//User Export Sub Functions;
//Date Filter
function getDateFilter(
  startDate: string | undefined,
  endDate: string | undefined
): any {
  if (startDate !== undefined && endDate !== undefined) {
    const startOfDay = moment
      .tz(startDate as MomentInput, "Asia/Kolkata")
      .startOf("day")
      .format("YYYY-MM-DD HH:mm:ss");
    const endOfDay = moment
      .tz(endDate as MomentInput, "Asia/Kolkata")
      .endOf("day")
      .format("YYYY-MM-DD HH:mm:ss");
    return { [Op.between]: [startOfDay, endOfDay] };
  }
  return undefined;
}

//Data Column and Data key, value rearrange (Final Data)
async function getUserFinalData(userData: any) {
  //GET ALL CALL CENTER AND CLIENT DETAILS
  const getMasterDetails = await axios.post(
    `${masterService}/${endpoint.getMasterDetails}`,
    {
      getAllCallCenters: true,
      getAllClients: true,
      getAllUserAgentLevels: true,
    }
  );

  let allCallCenterDetails: any = [];
  let allClientDetails: any = [];
  let allUserAgentLevels: any = [];
  if (getMasterDetails.data && getMasterDetails.data.success) {
    allCallCenterDetails = getMasterDetails.data.data.allCallCenters;
    allClientDetails = getMasterDetails.data.data.allClients;
    allUserAgentLevels = getMasterDetails.data.data.allUserAgentLevels;
  }

  const transformedData = await Promise.all(
    userData.map(async (user: any) => {
      //ROLE
      const roleNameById = await Role.findOne({
        where: { id: user.roleId },
        attributes: ["name"],
        paranoid: false,
      });

      //CALL CENTER
      const callCenterData = allCallCenterDetails.find(
        (allCallCenterDetail: any) =>
          allCallCenterDetail.id == user.callCenterId
      );

      //CLIENT
      let clientNames = [];
      if (user.userClients && user.userClients.length > 0) {
        const clientIds = user.userClients.map(
          (userClient: any) => userClient.clientId
        );
        for (const clientId of clientIds) {
          const clientData = allClientDetails.find(
            (allClientDetail: any) => allClientDetail.id == clientId
          );
          if (clientData) {
            clientNames.push(clientData.name);
          }
        }
      }

      //REPLACEMENT USER
      let replacementUser = null;
      if (user.replacementUserId) {
        replacementUser = await User.findOne({
          where: {
            id: user.replacementUserId,
          },
          attributes: ["id", "name"],
          paranoid: false,
        });
      }

      //RM NAMES
      const rmNames = [];
      if (user.roleId == 11) {
        //ZONAL MANAGER
        const regionalManagers: any = await User.findAll({
          attributes: ["id", "name"],
          where: {
            serviceZmId: user.id,
          },
          paranoid: false,
        });
        rmNames.push(
          ...regionalManagers.map(
            (regionalManager: any) => regionalManager.name
          )
        );
      }

      //ZM NAMES
      const zmNames = [];
      if (user.roleId == 12) {
        //NATIONAL MANAGER
        const zonalManagers: any = await User.findAll({
          attributes: ["id", "name"],
          where: {
            serviceNmId: user.id,
          },
          paranoid: false,
        });

        zmNames.push(
          ...zonalManagers.map((zonalManager: any) => zonalManager.name)
        );
      }

      //CALL CENTER
      const levelData = allUserAgentLevels.find(
        (allUserAgentLevel: any) => allUserAgentLevel.id == user.levelId
      );

      //TEAM LEADER USER
      let teamLeader = null;
      if (user.tlId) {
        teamLeader = await User.findOne({
          where: {
            id: user.tlId,
          },
          attributes: ["id", "name"],
          paranoid: false,
        });
      }

      //SME USER
      let smeUser = null;
      if (user.smeUserId) {
        smeUser = await User.findOne({
          where: {
            id: user.smeUserId,
          },
          attributes: ["id", "name"],
          paranoid: false,
        });
      }

      return {
        Name: user.name,
        Code: user.code,
        Role: roleNameById ? roleNameById.dataValues.name : "",
        Email: user.email,
        "Mobile Number": user.mobileNumber,
        "User Name": user.userName,
        "Call Center": callCenterData ? callCenterData.name : "",
        Clients: clientNames.length > 0 ? clientNames.join(", ") : "",
        Address: user.address,
        "RM Names": rmNames.join(", "),
        "ZM Names": zmNames.join(", "),
        "Replacement User": replacementUser
          ? replacementUser.dataValues.name
          : "",
        Level: levelData ? levelData.name : "",
        "Team Leader": teamLeader ? teamLeader.dataValues.name : "",
        SME: smeUser ? smeUser.dataValues.name : "",
        "Created At": moment
          .tz(user.createdAt, "Asia/Kolkata")
          .format("DD/MM/YYYY hh:mm A"),
        Status: user.deletedAt ? "Inactive" : "Active",
      };
    })
  );

  return transformedData;
}

export default new UserMasterController();
