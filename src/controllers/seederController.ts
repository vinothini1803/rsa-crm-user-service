import { Op } from "sequelize";
import * as ExcelJS from "exceljs";
import path from "path";
import {
  User,
  Role,
  Permission,
  PermissionRole,
} from "../database/models/index";
const utils = require("../lib/utils");

class SeederController {
  constructor() { }

  public async seed(req: any, res: any) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        path.resolve("seeder-files", "./masterData.xlsx")
      );

      //ROLES
      const roleWorksheet: any = workbook.getWorksheet(1); // Assuming data is in the first worksheet
      await roleWorksheet.eachRow(async (row: any, rowNumber: number) => {
        if (rowNumber !== 1) {
          const [, id, name, displayName] = row.values;
          if (name) {
            const [role, created] = await Role.findOrCreate({
              where: { id: id },
              defaults: {
                name: name,
                displayName: displayName,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            });
          }
        }
      });
      //DEALERS
      const dealerWorksheet: any = workbook.getWorksheet(2); // Assuming data is in the first worksheet
      await dealerWorksheet.eachRow(async (row: any, rowNumber: number) => {
        if (rowNumber !== 1) {
          const [, id, code, name, mobile, email, deletedAt] = row.values;
          if (code && name) {
            let deletedAtVal = null;
            if (typeof deletedAt !== "undefined") {
              deletedAtVal = new Date();
            }
            const saltHash = utils.genPassword(code);
            const [user, created] = await User.findOrCreate({
              where: { userTypeId: 140, entityId: id },
              defaults: {
                roleId: 2,
                code: code,
                name: name,
                userName: code,
                mobileNumber: mobile,
                email: email,
                password: saltHash.hash,
                salt: saltHash.salt,
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: deletedAtVal,
              },
            });
          }
        }
      });

      //ASPS
      const aspWorksheet: any = workbook.getWorksheet(3); // Assuming data is in the first worksheet
      await aspWorksheet.eachRow(async (row: any, rowNumber: number) => {
        if (rowNumber !== 1) {
          const [, id, code, name, contactNumber, deletedAt] = row.values;
          if (code) {
            let deletedAtVal = null;
            if (typeof deletedAt !== "undefined") {
              deletedAtVal = new Date();
            }
            const saltHash = utils.genPassword(contactNumber.toString());
            const [user, created] = await User.findOrCreate({
              where: { userTypeId: 142, entityId: id },
              defaults: {
                roleId: 4,
                code: code,
                name: name ? name : null,
                userName: contactNumber,
                mobileNumber: contactNumber,
                password: saltHash.hash,
                salt: saltHash.salt,
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: deletedAtVal,
              },
            });
          }
        }
      });

      //ASP MECHANIC
      const aspMechanicWorksheet: any = workbook.getWorksheet(4); // Assuming data is in the first worksheet
      await aspMechanicWorksheet.eachRow(
        async (row: any, rowNumber: number) => {
          if (rowNumber !== 1) {
            const [, id, code, name, contactNumber, deletedAt] = row.values;
            if (code) {
              let deletedAtVal = null;
              if (typeof deletedAt !== "undefined") {
                deletedAtVal = new Date();
              }
              const saltHash = utils.genPassword(contactNumber.toString());
              const [user, created] = await User.findOrCreate({
                where: { userTypeId: 143, entityId: id },
                defaults: {
                  roleId: 5,
                  code: code,
                  name: name ? name : null,
                  userName: contactNumber,
                  mobileNumber: contactNumber,
                  password: saltHash.hash,
                  salt: saltHash.salt,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                  deletedAt: deletedAtVal,
                },
              });
            }
          }
        }
      );

      //CALL CENTER AGENTS
      const callCenterAgentWorksheet: any = workbook.getWorksheet(5); // Assuming data is in the first worksheet
      await callCenterAgentWorksheet.eachRow(
        async (row: any, rowNumber: number) => {
          if (rowNumber !== 1) {
            const [, id, callCenterId, code, name, email, contactNumber] =
              row.values;
            if (code) {
              const saltHash = utils.genPassword(code.toString());
              const [user, created] = await User.findOrCreate({
                where: { userTypeId: 141, entityId: id },
                defaults: {
                  roleId: 3,
                  code: code,
                  name: name ? name : null,
                  userName: code,
                  mobileNumber: contactNumber,
                  email: email,
                  password: saltHash.hash,
                  callCenterId: callCenterId,
                  salt: saltHash.salt,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              });
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        message: "Seeders Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  // public async permissionSeeder(req: any, res: any) {
  //   try {
  //     const permissions = [
  //       //MASTER
  //       {
  //         parent: null,
  //         typeId: 230, //WEB
  //         name: "master",
  //         displayName: "Master",
  //         description: null,
  //       },
  //       //DEALER
  //       {
  //         parent: "master",
  //         typeId: 230, //WEB
  //         name: "dealer",
  //         displayName: "Dealer",
  //         description: "Dealer Master",
  //       },
  //       {
  //         parent: "dealer",
  //         typeId: 230, //WEB
  //         name: "add-dealer",
  //         displayName: "Add",
  //         description: "Add Dealer",
  //       },
  //       {
  //         parent: "dealer",
  //         typeId: 230, //WEB
  //         name: "edit-dealer",
  //         displayName: "Edit",
  //         description: "Edit Dealer",
  //       },
  //       {
  //         parent: "dealer",
  //         typeId: 230, //WEB
  //         name: "delete-dealer",
  //         displayName: "Delete",
  //         description: "Delete Dealer",
  //       },
  //       {
  //         parent: "dealer",
  //         typeId: 230, //WEB
  //         name: "update-status-dealer",
  //         displayName: "Update Status",
  //         description: "Update Status Dealer",
  //       },
  //       {
  //         parent: "dealer",
  //         typeId: 230, //WEB
  //         name: "view-dealer",
  //         displayName: "View",
  //         description: "View Dealer",
  //       },

  //       //ADMIN
  //       {
  //         parent: null,
  //         typeId: 230, //WEB
  //         name: "admin",
  //         displayName: "Admin",
  //         description: null,
  //       },
  //       //ROLE
  //       {
  //         parent: "admin",
  //         typeId: 230, //WEB
  //         name: "role",
  //         displayName: "Role",
  //         description: "Role Master",
  //       },
  //       {
  //         parent: "role",
  //         typeId: 230, //WEB
  //         name: "add-role",
  //         displayName: "Add",
  //         description: "Add Role",
  //       },
  //       {
  //         parent: "role",
  //         typeId: 230, //WEB
  //         name: "edit-role",
  //         displayName: "Edit",
  //         description: "Edit Role",
  //       },
  //       {
  //         parent: "role",
  //         typeId: 230, //WEB
  //         name: "delete-role",
  //         displayName: "Delete",
  //         description: "Delete Role",
  //       },
  //       {
  //         parent: "role",
  //         typeId: 230, //WEB
  //         name: "update-status-role",
  //         displayName: "Update Status",
  //         description: "Update Status Role",
  //       },
  //       //USER
  //       {
  //         parent: "admin",
  //         typeId: 230, //WEB
  //         name: "user",
  //         displayName: "User",
  //         description: "User Master",
  //       },
  //       {
  //         parent: "user",
  //         typeId: 230, //WEB
  //         name: "add-user",
  //         displayName: "Add",
  //         description: "Add User",
  //       },
  //       {
  //         parent: "user",
  //         typeId: 230, //WEB
  //         name: "edit-user",
  //         displayName: "Edit",
  //         description: "Edit User",
  //       },
  //       {
  //         parent: "user",
  //         typeId: 230, //WEB
  //         name: "delete-user",
  //         displayName: "Delete",
  //         description: "Delete User",
  //       },
  //       {
  //         parent: "user",
  //         typeId: 230, //WEB
  //         name: "update-status-user",
  //         displayName: "Update Status",
  //         description: "Update Status User",
  //       },
  //       //ASP
  //       {
  //         parent: "admin",
  //         typeId: 230, //WEB
  //         name: "asp",
  //         displayName: "ASP",
  //         description: "ASP Master",
  //       },
  //       {
  //         parent: "asp",
  //         typeId: 230, //WEB
  //         name: "add-asp",
  //         displayName: "Add",
  //         description: "Add ASP",
  //       },
  //       {
  //         parent: "asp",
  //         typeId: 230, //WEB
  //         name: "edit-asp",
  //         displayName: "Edit",
  //         description: "Edit ASP",
  //       },
  //       {
  //         parent: "asp",
  //         typeId: 230, //WEB
  //         name: "delete-asp",
  //         displayName: "Delete",
  //         description: "Delete ASP",
  //       },
  //       {
  //         parent: "asp",
  //         typeId: 230, //WEB
  //         name: "update-status-asp",
  //         displayName: "Update Status",
  //         description: "Update Status ASP",
  //       },
  //       {
  //         parent: "asp",
  //         typeId: 230, //WEB
  //         name: "view-asp",
  //         displayName: "View",
  //         description: "View ASP",
  //       },

  //       //ACTIVE DELIVERY REQUESTS
  //       {
  //         parent: null,
  //         typeId: 231, //MOBILE
  //         name: "active-delivery-request-mb",
  //         displayName: "Active Delivery Request",
  //         description: "Active Delivery Request list for ASP",
  //       },

  //       //INPROGRESS DELIVERY REQUESTS
  //       {
  //         parent: null,
  //         typeId: 231, //MOBILE
  //         name: "inprogress-delivery-request-mb",
  //         displayName: "Inprogress Delivery Request",
  //         description: "Inprogress Delivery Request list for ASP",
  //       },

  //       //ONGOING DELIVERY REQUESTS
  //       {
  //         parent: null,
  //         typeId: 231, //MOBILE
  //         name: "ongoing-delivery-request-mb",
  //         displayName: "Ongoing Delivery Request",
  //         description: "Ongoing Delivery Request list for ASP Mechanics",
  //       },

  //       //COMPLETED DELIVERY REQUESTS
  //       {
  //         parent: null,
  //         typeId: 231, //MOBILE
  //         name: "completed-delivery-request-mb",
  //         displayName: "Completed Delivery Request",
  //         description: "Completed Delivery Request list for ASP Mechanics",
  //       },

  //       //DELIVERY REQUESTS LIST
  //       {
  //         parent: null,
  //         typeId: 231, //MOBILE
  //         name: "delivery-request-mb",
  //         displayName: "Delivery Request",
  //         description: "Delivery Request list for ASP and ASP Mechanics",
  //       },
  //       {
  //         parent: "delivery-request-mb",
  //         typeId: 231, //MOBILE
  //         name: "own-driver-delivery-request-mb",
  //         displayName: "Own Drivers",
  //         description: "Own Drivers Delivery Requests",
  //       },
  //       {
  //         parent: "delivery-request-mb",
  //         typeId: 231, //MOBILE
  //         name: "own-delivery-request-mb",
  //         displayName: "Own",
  //         description: "Own Delivery Requests",
  //       },
  //       {
  //         parent: "delivery-request-mb",
  //         typeId: 231, //MOBILE
  //         name: "view-delivery-request-mb",
  //         displayName: "View",
  //         description: "View Delivery Requests",
  //       },
  //     ];

  //     for (const permissionVal of permissions) {
  //       let parentId = null;
  //       if (permissionVal.parent) {
  //         const parentPermissionExist = await Permission.findOne({
  //           where: {
  //             name: permissionVal.parent,
  //           },
  //           attributes: ["id"],
  //         });
  //         parentId = parentPermissionExist
  //           ? parentPermissionExist.dataValues.id
  //           : null;
  //       }
  //       await Permission.findOrCreate({
  //         where: {
  //           name: permissionVal.name,
  //         },
  //         defaults: {
  //           parentId: parentId,
  //           typeId: permissionVal.typeId,
  //           name: permissionVal.name,
  //           displayName: permissionVal.displayName,
  //           description: permissionVal.description,
  //           createdAt: new Date(),
  //           updatedAt: new Date(),
  //         },
  //       });
  //     }

  //     return res.status(200).json({
  //       success: true,
  //       message: "Seeders Run Successfully",
  //     });
  //   } catch (error: any) {
  //     return res.status(500).json({
  //       success: false,
  //       error: error.message,
  //     });
  //   }
  // }

  public async regionalManagerSeeder(req: any, res: any) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        path.resolve("seeder-files", "./regionalManagerData.xlsx")
      );

      //REGIONAL MANAGERS
      const regionalManagerWorksheet: any = workbook.getWorksheet(1); // Assuming data is in the first worksheet
      await regionalManagerWorksheet.eachRow(
        async (row: any, rowNumber: number) => {
          if (rowNumber !== 1) {
            const [, Code, Name, ContactNumber, Email] = row.values;
            if (Name && ContactNumber) {
              const trimedRmCode = Code ? String(Code).trim() : null;
              const trimedRmContactNumber = String(ContactNumber).trim();
              const trimedRmEmail = Email ? String(Email).trim() : null;
              const saltHash = utils.genPassword(trimedRmContactNumber);
              await User.findOrCreate({
                where: { userName: trimedRmContactNumber },
                defaults: {
                  roleId: 6,
                  code: trimedRmCode,
                  name: Name.trim(),
                  userName: trimedRmContactNumber,
                  mobileNumber: trimedRmContactNumber,
                  email: trimedRmEmail,
                  password: saltHash.hash,
                  salt: saltHash.salt,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              });
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        message: "Seeder Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  public async userDataSeeder(req: any, res: any) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        path.resolve("seeder-files", "./userData.xlsx")
      );

      const userWorksheet: any = workbook.getWorksheet(1);
      await userWorksheet.eachRow(async (row: any, rowNumber: number) => {
        if (rowNumber !== 1) {
          const [
            ,
            roleName,
            code,
            name,
            mobileNumber,
            email,
            userName,
            address,
          ] = row.values;
          if (userName) {
            const trimedRoleName = roleName ? String(roleName).trim() : null;
            const trimedCode = code ? String(code).trim() : null;
            const trimedName = name ? String(name).trim() : null;
            const trimedMobileNumber = mobileNumber
              ? String(mobileNumber).trim()
              : null;
            const trimedEmail = email ? String(email).trim() : null;
            const trimedUserName = userName ? String(userName).trim() : null;
            const trimmedAddress = address ? String(address).trim() : null;

            const [saltHash, role, userExists] = await Promise.all([
              utils.genPassword(trimedMobileNumber),
              Role.findOne({
                attributes: ["id"],
                where: {
                  name: trimedRoleName,
                },
                paranoid: false,
              }),
              User.findOne({
                attributes: ["id"],
                where: {
                  userName: trimedUserName,
                },
                paranoid: false,
              }),
            ]);

            const userData = {
              roleId: role ? role.dataValues.id : null,
              code: trimedCode,
              name: trimedName,
              userName: trimedUserName,
              mobileNumber: trimedMobileNumber,
              password: saltHash.hash,
              salt: saltHash.salt,
              email: trimedEmail,
              address: trimmedAddress,
              isNewUser: 1,
            };

            if (!userExists) {
              await User.create(userData);
            } else {
              await User.update(userData, {
                where: {
                  id: userExists.dataValues.id,
                },
              });
            }
          }
        }
      });

      return res.status(200).json({
        success: true,
        message: "Seeder Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async nationalAndZonalManagerMappingSeeder(req: any, res: any) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(
        path.resolve(
          "seeder-files",
          "./nationalAndZonalManagerMappingData.xlsx"
        )
      );

      //NATIONAL MANAGER MAPPING FOR ZONAL
      const nationalManagerMappingWorksheet: any = workbook.getWorksheet(1);
      await nationalManagerMappingWorksheet.eachRow(
        async (row: any, rowNumber: number) => {
          if (rowNumber !== 1) {
            const [, nationalManager, zonalManagers] = row.values;

            const trimedNationalManager = nationalManager
              ? String(nationalManager).trim()
              : null;
            const zonalManagersArray = zonalManagers.split(",");

            const nationalManagerExists = await User.findOne({
              attributes: ["id"],
              where: {
                name: trimedNationalManager,
                roleId: 12, //National Manager
              },
              paranoid: false,
            });

            if (nationalManagerExists) {
              for (const zonalManager of zonalManagersArray) {
                const trimedZonalManager = zonalManager
                  ? String(zonalManager).trim()
                  : null;

                const zonalManagerExists = await User.findOne({
                  attributes: ["id"],
                  where: {
                    name: trimedZonalManager,
                    roleId: 11, //Zonal Manager
                  },
                  paranoid: false,
                });
                if (zonalManagerExists) {
                  await User.update(
                    {
                      serviceNmId: nationalManagerExists.dataValues.id,
                    },
                    {
                      where: {
                        id: zonalManagerExists.dataValues.id,
                      },
                    }
                  );
                } else {
                  console.log(`Zonal manager not found ${trimedZonalManager}`);
                }
              }
            } else {
              console.log(
                `National manager not found ${trimedNationalManager}`
              );
            }
          }
        }
      );

      //ZONAL MAPPING FOR REGIONAL MANAGER
      const zonalManagerMappingWorksheet: any = workbook.getWorksheet(2);
      await zonalManagerMappingWorksheet.eachRow(
        async (row: any, rowNumber: number) => {
          if (rowNumber !== 1) {
            const [, zonalManager, regionalManagers] = row.values;

            const trimedZonalManager = zonalManager
              ? String(zonalManager).trim()
              : null;
            const regionalManagersArray = regionalManagers.split(",");

            const zonalManagerExists = await User.findOne({
              attributes: ["id"],
              where: {
                name: trimedZonalManager,
                roleId: 11, //Zonal Manager
              },
              paranoid: false,
            });

            if (zonalManagerExists) {
              for (const regionalManager of regionalManagersArray) {
                const trimedRegionalManager = regionalManager
                  ? String(regionalManager).trim()
                  : null;

                const regionalManagerExists = await User.findOne({
                  attributes: ["id"],
                  where: {
                    name: trimedRegionalManager,
                    roleId: 6, //Service Regional Manager
                  },
                  paranoid: false,
                });
                if (regionalManagerExists) {
                  await User.update(
                    {
                      serviceZmId: zonalManagerExists.dataValues.id,
                    },
                    {
                      where: {
                        id: regionalManagerExists.dataValues.id,
                      },
                    }
                  );
                } else {
                  console.log(
                    `Regional manager not found ${trimedRegionalManager}`
                  );
                }
              }
            } else {
              console.log(`Zonal manager not found ${trimedZonalManager}`);
            }
          }
        }
      );

      return res.status(200).json({
        success: true,
        message: "Seeder Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async permissionSeeder(req: any, res: any) {
    try {
      const permissions = [
        //MASTER
        {
          parent: null,
          typeId: 230, //WEB
          name: "master",
          displayName: "Master",
          description: null,
          displayOrder: 1,
        },

        //VEHICLE MAKE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "vehicle-make",
          displayName: "Vehicle Make",
          description: "Vehicle Make",
          displayOrder: 1,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "add-vehicle-make",
          displayName: "Add",
          description: "Add Vehicle Make",
          displayOrder: 1,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "edit-vehicle-make",
          displayName: "Edit",
          description: "Edit Vehicle Make",
          displayOrder: 2,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "delete-vehicle-make",
          displayName: "Delete",
          description: "Delete Vehicle Make",
          displayOrder: 3,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "update-status-vehicle-make",
          displayName: "Update Status",
          description: "Update Status Vehicle Make",
          displayOrder: 4,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "import-vehicle-make",
          displayName: "Import",
          description: "Import Vehicle Make",
          displayOrder: 5,
        },
        {
          parent: "vehicle-make",
          typeId: 230, //WEB
          name: "export-vehicle-make",
          displayName: "Export",
          description: "Export Vehicle Make",
          displayOrder: 6,
        },

        //VEHICLE MODEL
        {
          parent: "master",
          typeId: 230, //WEB
          name: "vehicle-model",
          displayName: "Vehicle Model",
          description: "Vehicle Model",
          displayOrder: 2,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "add-vehicle-model",
          displayName: "Add",
          description: "Add Vehicle Model",
          displayOrder: 1,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "edit-vehicle-model",
          displayName: "Edit",
          description: "Edit Vehicle Model",
          displayOrder: 2,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "delete-vehicle-model",
          displayName: "Delete",
          description: "Delete Vehicle Model",
          displayOrder: 3,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "update-status-vehicle-model",
          displayName: "Update Status",
          description: "Update Status Vehicle Model",
          displayOrder: 4,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "import-vehicle-model",
          displayName: "Import",
          description: "Import Vehicle Model",
          displayOrder: 5,
        },
        {
          parent: "vehicle-model",
          typeId: 230, //WEB
          name: "export-vehicle-model",
          displayName: "Export",
          description: "Export Vehicle Model",
          displayOrder: 6,
        },

        //VEHICLE TYPE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "vehicle-type",
          displayName: "Vehicle Type",
          description: "Vehicle Type",
          displayOrder: 3,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "add-vehicle-type",
          displayName: "Add",
          description: "Add Vehicle Type",
          displayOrder: 1,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "edit-vehicle-type",
          displayName: "Edit",
          description: "Edit Vehicle Type",
          displayOrder: 2,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "delete-vehicle-type",
          displayName: "Delete",
          description: "Delete Vehicle Type",
          displayOrder: 3,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "update-status-vehicle-type",
          displayName: "Update Status",
          description: "Update Status Vehicle Type",
          displayOrder: 4,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "import-vehicle-type",
          displayName: "Import",
          description: "Import Vehicle Type",
          displayOrder: 5,
        },
        {
          parent: "vehicle-type",
          typeId: 230, //WEB
          name: "export-vehicle-type",
          displayName: "Export",
          description: "Export Vehicle Type",
          displayOrder: 6,
        },

        //ASP ACTIVITY REJECT REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "asp-activity-reject-reason",
          displayName: "ASP Activity Reject Reason",
          description: "ASP Activity Reject Reason",
          displayOrder: 4,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "add-asp-activity-reject-reason",
          displayName: "Add",
          description: "Add ASP Activity Reject Reason",
          displayOrder: 1,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "edit-asp-activity-reject-reason",
          displayName: "Edit",
          description: "Edit ASP Activity Reject Reason",
          displayOrder: 2,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "delete-asp-activity-reject-reason",
          displayName: "Delete",
          description: "Delete ASP Activity Reject Reason",
          displayOrder: 3,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "update-status-asp-activity-reject-reason",
          displayName: "Update Status",
          description: "Update Status ASP Activity Reject Reason",
          displayOrder: 4,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "import-asp-activity-reject-reason",
          displayName: "Import",
          description: "Import ASP Activity Reject Reason",
          displayOrder: 5,
        },
        {
          parent: "asp-activity-reject-reason",
          typeId: 230, //WEB
          name: "export-asp-activity-reject-reason",
          displayName: "Export",
          description: "Export ASP Activity Reject Reason",
          displayOrder: 6,
        },

        //CASE SUBJECT
        {
          parent: "master",
          typeId: 230, //WEB
          name: "case-subject",
          displayName: "Case Subject",
          description: "Case Subject",
          displayOrder: 5,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "add-case-subject",
          displayName: "Add",
          description: "Add Case Subject",
          displayOrder: 1,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "edit-case-subject",
          displayName: "Edit",
          description: "Edit Case Subject",
          displayOrder: 2,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "delete-case-subject",
          displayName: "Delete",
          description: "Delete Case Subject",
          displayOrder: 3,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "update-status-case-subject",
          displayName: "Update Status",
          description: "Update Status Case Subject",
          displayOrder: 4,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "import-case-subject",
          displayName: "Import",
          description: "Import Case Subject",
          displayOrder: 5,
        },
        {
          parent: "case-subject",
          typeId: 230, //WEB
          name: "export-case-subject",
          displayName: "Export",
          description: "Export Case Subject",
          displayOrder: 6,
        },

        //SUB SERVICE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "sub-service",
          displayName: "Sub Service",
          description: "Sub Service",
          displayOrder: 6,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "add-sub-service",
          displayName: "Add",
          description: "Add Sub Service",
          displayOrder: 1,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "edit-sub-service",
          displayName: "Edit",
          description: "Edit Sub Service",
          displayOrder: 2,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "delete-sub-service",
          displayName: "Delete",
          description: "Delete Sub Service",
          displayOrder: 3,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "update-status-sub-service",
          displayName: "Update Status",
          description: "Update Status Sub Service",
          displayOrder: 4,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "import-sub-service",
          displayName: "Import",
          description: "Import Sub Service",
          displayOrder: 5,
        },
        {
          parent: "sub-service",
          typeId: 230, //WEB
          name: "export-sub-service",
          displayName: "Export",
          description: "Export Sub Service",
          displayOrder: 6,
        },

        //SLA REASONS
        {
          parent: "master",
          typeId: 230, //WEB
          name: "sla-reason",
          displayName: "SLA Reason",
          description: "SLA Reason",
          displayOrder: 7,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "add-sla-reason",
          displayName: "Add",
          description: "Add SLA Reason",
          displayOrder: 1,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "edit-sla-reason",
          displayName: "Edit",
          description: "Edit SLA Reason",
          displayOrder: 2,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "delete-sla-reason",
          displayName: "Delete",
          description: "Delete SLA Reason",
          displayOrder: 3,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "update-status-sla-reason",
          displayName: "Update Status",
          description: "Update Status SLA Reason",
          displayOrder: 4,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "import-sla-reason",
          displayName: "Import",
          description: "Import SLA Reason",
          displayOrder: 5,
        },
        {
          parent: "sla-reason",
          typeId: 230, //WEB
          name: "export-sla-reason",
          displayName: "Export",
          description: "Export SLA Reason",
          displayOrder: 6,
        },

        //ESCALATION REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "escalation-reason",
          displayName: "Escalation Reason",
          description: "Escalation Reason",
          displayOrder: 8,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "add-escalation-reason",
          displayName: "Add",
          description: "Add Escalation Reason",
          displayOrder: 1,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "edit-escalation-reason",
          displayName: "Edit",
          description: "Edit Escalation Reason",
          displayOrder: 2,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "delete-escalation-reason",
          displayName: "Delete",
          description: "Delete Escalation Reason",
          displayOrder: 3,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "update-status-escalation-reason",
          displayName: "Update Status",
          description: "Update Status Escalation Reason",
          displayOrder: 4,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "import-escalation-reason",
          displayName: "Import",
          description: "Import Escalation Reason",
          displayOrder: 5,
        },
        {
          parent: "escalation-reason",
          typeId: 230, //WEB
          name: "export-escalation-reason",
          displayName: "Export",
          description: "Export Escalation Reason",
          displayOrder: 6,
        },

        //SYSTEM ISSUE REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "system-issue-reason",
          displayName: "System Issue Reason",
          description: "System Issue Reason",
          displayOrder: 9,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "add-system-issue-reason",
          displayName: "Add",
          description: "Add System Issue Reason",
          displayOrder: 1,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "edit-system-issue-reason",
          displayName: "Edit",
          description: "Edit System Issue Reason",
          displayOrder: 2,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "delete-system-issue-reason",
          displayName: "Delete",
          description: "Delete System Issue Reason",
          displayOrder: 3,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "update-status-system-issue-reason",
          displayName: "Update Status",
          description: "Update Status System Issue Reason",
          displayOrder: 4,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "import-system-issue-reason",
          displayName: "Import",
          description: "Import System Issue Reason",
          displayOrder: 5,
        },
        {
          parent: "system-issue-reason",
          typeId: 230, //WEB
          name: "export-system-issue-reason",
          displayName: "Export",
          description: "Export System Issue Reason",
          displayOrder: 6,
        },

        //LANGUAGE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "language",
          displayName: "Language",
          description: "Language",
          displayOrder: 10,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "add-language",
          displayName: "Add",
          description: "Add Language",
          displayOrder: 1,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "edit-language",
          displayName: "Edit",
          description: "Edit Language",
          displayOrder: 2,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "delete-language",
          displayName: "Delete",
          description: "Delete Language",
          displayOrder: 3,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "update-status-language",
          displayName: "Update Status",
          description: "Update Status Language",
          displayOrder: 4,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "import-language",
          displayName: "Import",
          description: "Import Language",
          displayOrder: 5,
        },
        {
          parent: "language",
          typeId: 230, //WEB
          name: "export-language",
          displayName: "Export",
          description: "Export Language",
          displayOrder: 6,
        },

        //ASP Rejected CC Detail Reason
        {
          parent: "master",
          typeId: 230, //WEB
          name: "asp-rejected-cc-detail-reason",
          displayName: "ASP Rejected CC Detail Reason",
          description: "ASP Rejected CC Detail Reason",
          displayOrder: 11,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "add-asp-rejected-cc-detail-reason",
          displayName: "Add",
          description: "Add ASP Rejected CC Detail Reason",
          displayOrder: 1,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "edit-asp-rejected-cc-detail-reason",
          displayName: "Edit",
          description: "Edit ASP Rejected CC Detail Reason",
          displayOrder: 2,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "delete-asp-rejected-cc-detail-reason",
          displayName: "Delete",
          description: "Delete ASP Rejected CC Detail Reason",
          displayOrder: 3,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "update-status-asp-rejected-cc-detail-reason",
          displayName: "Update Status",
          description: "Update Status ASP Rejected CC Detail Reason",
          displayOrder: 4,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "import-asp-rejected-cc-detail-reason",
          displayName: "Import",
          description: "Import ASP Rejected CC Detail Reason",
          displayOrder: 5,
        },
        {
          parent: "asp-rejected-cc-detail-reason",
          typeId: 230, //WEB
          name: "export-asp-rejected-cc-detail-reason",
          displayName: "Export",
          description: "Export ASP Rejected CC Detail Reason",
          displayOrder: 6,
        },

        //CONDITION OF VEHICLE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "condition-of-vehicle",
          displayName: "Condition Of Vehicle",
          description: "Condition Of Vehicle",
          displayOrder: 12,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "add-condition-of-vehicle",
          displayName: "Add",
          description: "Add Condition Of Vehicle",
          displayOrder: 1,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "edit-condition-of-vehicle",
          displayName: "Edit",
          description: "Edit Condition Of Vehicle",
          displayOrder: 2,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "delete-condition-of-vehicle",
          displayName: "Delete",
          description: "Delete Condition Of Vehicle",
          displayOrder: 3,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "update-status-condition-of-vehicle",
          displayName: "Update Status",
          description: "Update Status Condition Of Vehicle",
          displayOrder: 4,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "import-condition-of-vehicle",
          displayName: "Import",
          description: "Import Condition Of Vehicle",
          displayOrder: 5,
        },
        {
          parent: "condition-of-vehicle",
          typeId: 230, //WEB
          name: "export-condition-of-vehicle",
          displayName: "Export",
          description: "Export Condition Of Vehicle",
          displayOrder: 6,
        },

        //MANUAL LOCATION REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "manual-location-reason",
          displayName: "Manual Location Reason",
          description: "Manual Location Reason",
          displayOrder: 13,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "add-manual-location-reason",
          displayName: "Add",
          description: "Add Manual Location Reason",
          displayOrder: 1,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "edit-manual-location-reason",
          displayName: "Edit",
          description: "Edit Manual Location Reason",
          displayOrder: 2,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "delete-manual-location-reason",
          displayName: "Delete",
          description: "Delete Manual Location Reason",
          displayOrder: 3,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "update-status-manual-location-reason",
          displayName: "Update Status",
          description: "Update Status Manual Location Reason",
          displayOrder: 4,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "import-manual-location-reason",
          displayName: "Import",
          description: "Import Manual Location Reason",
          displayOrder: 5,
        },
        {
          parent: "manual-location-reason",
          typeId: 230, //WEB
          name: "export-manual-location-reason",
          displayName: "Export",
          description: "Export Manual Location Reason",
          displayOrder: 6,
        },

        //CASE CANCEL REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "case-cancel-reason",
          displayName: "Case Cancel Reason",
          description: "Case Cancel Reason",
          displayOrder: 14,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "add-case-cancel-reason",
          displayName: "Add",
          description: "Add Case Cancel Reason",
          displayOrder: 1,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "edit-case-cancel-reason",
          displayName: "Edit",
          description: "Edit Case Cancel Reason",
          displayOrder: 2,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "delete-case-cancel-reason",
          displayName: "Delete",
          description: "Delete Case Cancel Reason",
          displayOrder: 3,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "update-status-case-cancel-reason",
          displayName: "Update Status",
          description: "Update Status Case Cancel Reason",
          displayOrder: 4,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "import-case-cancel-reason",
          displayName: "Import",
          description: "Import Case Cancel Reason",
          displayOrder: 5,
        },
        {
          parent: "case-cancel-reason",
          typeId: 230, //WEB
          name: "export-case-cancel-reason",
          displayName: "Export",
          description: "Export Case Cancel Reason",
          displayOrder: 6,
        },

        //POLICY PREMIUM
        {
          parent: "master",
          typeId: 230, //WEB
          name: "policy-premium",
          displayName: "Policy Premium",
          description: "Policy Premium",
          displayOrder: 15,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "add-policy-premium",
          displayName: "Add",
          description: "Add Policy Premium",
          displayOrder: 1,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "edit-policy-premium",
          displayName: "Edit",
          description: "Edit Policy Premium",
          displayOrder: 2,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "delete-policy-premium",
          displayName: "Delete",
          description: "Delete Policy Premium",
          displayOrder: 3,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "update-status-policy-premium",
          displayName: "Update Status",
          description: "Update Status Policy Premium",
          displayOrder: 4,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "import-policy-premium",
          displayName: "Import",
          description: "Import Policy Premium",
          displayOrder: 5,
        },
        {
          parent: "policy-premium",
          typeId: 230, //WEB
          name: "export-policy-premium",
          displayName: "Export",
          description: "Export Policy Premium",
          displayOrder: 6,
        },

        //DISPOSITION
        {
          parent: "master",
          typeId: 230, //WEB
          name: "disposition",
          displayName: "Disposition",
          description: "Disposition",
          displayOrder: 16,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "add-disposition",
          displayName: "Add",
          description: "Add Disposition",
          displayOrder: 1,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "edit-disposition",
          displayName: "Edit",
          description: "Edit Disposition",
          displayOrder: 2,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "delete-disposition",
          displayName: "Delete",
          description: "Delete Disposition",
          displayOrder: 3,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "update-status-disposition",
          displayName: "Update Status",
          description: "Update Status Disposition",
          displayOrder: 4,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "import-disposition",
          displayName: "Import",
          description: "Import Disposition",
          displayOrder: 5,
        },
        {
          parent: "disposition",
          typeId: 230, //WEB
          name: "export-disposition",
          displayName: "Export",
          description: "Export Disposition",
          displayOrder: 6,
        },

        //ASP ACTIVITY CANCEL REASON
        {
          parent: "master",
          typeId: 230, //WEB
          name: "asp-activity-cancel-reason",
          displayName: "ASP Activity Cancel Reason",
          description: "ASP Activity Cancel Reason",
          displayOrder: 17,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "add-asp-activity-cancel-reason",
          displayName: "Add",
          description: "Add ASP Activity Cancel Reason",
          displayOrder: 1,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "edit-asp-activity-cancel-reason",
          displayName: "Edit",
          description: "Edit ASP Activity Cancel Reason",
          displayOrder: 2,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "delete-asp-activity-cancel-reason",
          displayName: "Delete",
          description: "Delete ASP Activity Cancel Reason",
          displayOrder: 3,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "update-status-asp-activity-cancel-reason",
          displayName: "Update Status",
          description: "Update Status ASP Activity Cancel Reason",
          displayOrder: 4,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "import-asp-activity-cancel-reason",
          displayName: "Import",
          description: "Import ASP Activity Cancel Reason",
          displayOrder: 5,
        },
        {
          parent: "asp-activity-cancel-reason",
          typeId: 230, //WEB
          name: "export-asp-activity-cancel-reason",
          displayName: "Export",
          description: "Export ASP Activity Cancel Reason",
          displayOrder: 6,
        },

        //LOCATION
        {
          parent: "master",
          typeId: 230, //WEB
          name: "location",
          displayName: "Location",
          description: "Location",
          displayOrder: 18,
        },
        //CITY
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-city",
          displayName: "List City",
          description: "List City",
          displayOrder: 1,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-city",
          displayName: "Add City",
          description: "Add City",
          displayOrder: 2,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-city",
          displayName: "Edit City",
          description: "Edit City",
          displayOrder: 3,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-city",
          displayName: "Delete City",
          description: "Delete City",
          displayOrder: 4,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-city",
          displayName: "Update Status City",
          description: "Update Status City",
          displayOrder: 5,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-city",
          displayName: "Import City",
          description: "Import City",
          displayOrder: 6,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-city",
          displayName: "Export City",
          description: "Export City",
          displayOrder: 7,
        },
        //REGION
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-region",
          displayName: "List Region",
          description: "List Region",
          displayOrder: 8,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-region",
          displayName: "Add Region",
          description: "Add Region",
          displayOrder: 9,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-region",
          displayName: "Edit Region",
          description: "Edit Region",
          displayOrder: 10,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-region",
          displayName: "Delete Region",
          description: "Delete Region",
          displayOrder: 11,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-region",
          displayName: "Update Status Region",
          description: "Update Status Region",
          displayOrder: 12,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-region",
          displayName: "Import Region",
          description: "Import Region",
          displayOrder: 13,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-region",
          displayName: "Export Region",
          description: "Export Region",
          displayOrder: 14,
        },
        //STATE
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-state",
          displayName: "List State",
          description: "List State",
          displayOrder: 15,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-state",
          displayName: "Add State",
          description: "Add State",
          displayOrder: 16,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-state",
          displayName: "Edit State",
          description: "Edit State",
          displayOrder: 17,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-state",
          displayName: "Delete State",
          description: "Delete State",
          displayOrder: 18,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-state",
          displayName: "Update Status State",
          description: "Update Status State",
          displayOrder: 19,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-state",
          displayName: "Import State",
          description: "Import State",
          displayOrder: 20,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-state",
          displayName: "Export State",
          description: "Export State",
          displayOrder: 21,
        },
        //TALUK
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-taluk",
          displayName: "List Taluk",
          description: "List Taluk",
          displayOrder: 22,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-taluk",
          displayName: "Add Taluk",
          description: "Add Taluk",
          displayOrder: 23,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-taluk",
          displayName: "Edit Taluk",
          description: "Edit Taluk",
          displayOrder: 24,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-taluk",
          displayName: "Delete Taluk",
          description: "Delete Taluk",
          displayOrder: 25,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-taluk",
          displayName: "Update Status Taluk",
          description: "Update Status Taluk",
          displayOrder: 26,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-taluk",
          displayName: "Import Taluk",
          description: "Import Taluk",
          displayOrder: 27,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-taluk",
          displayName: "Export Taluk",
          description: "Export Taluk",
          displayOrder: 28,
        },
        //DISTRICT
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-district",
          displayName: "List District",
          description: "List District",
          displayOrder: 29,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-district",
          displayName: "Add District",
          description: "Add District",
          displayOrder: 30,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-district",
          displayName: "Edit District",
          description: "Edit District",
          displayOrder: 31,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-district",
          displayName: "Delete District",
          description: "Delete District",
          displayOrder: 32,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-district",
          displayName: "Update Status District",
          description: "Update Status District",
          displayOrder: 33,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-district",
          displayName: "Import District",
          description: "Import District",
          displayOrder: 34,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-district",
          displayName: "Export District",
          description: "Export District",
          displayOrder: 35,
        },
        //NEAREST CITY
        {
          parent: "location",
          typeId: 230, //WEB
          name: "list-nearest-city",
          displayName: "List Nearest City",
          description: "List Nearest City",
          displayOrder: 36,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "add-nearest-city",
          displayName: "Add Nearest City",
          description: "Add Nearest City",
          displayOrder: 37,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "edit-nearest-city",
          displayName: "Edit Nearest City",
          description: "Edit Nearest City",
          displayOrder: 38,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "delete-nearest-city",
          displayName: "Delete Nearest City",
          description: "Delete Nearest City",
          displayOrder: 39,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "update-status-nearest-city",
          displayName: "Update Status Nearest City",
          description: "Update Status Nearest City",
          displayOrder: 40,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "import-nearest-city",
          displayName: "Import Nearest City",
          description: "Import Nearest City",
          displayOrder: 41,
        },
        {
          parent: "location",
          typeId: 230, //WEB
          name: "export-nearest-city",
          displayName: "Export Nearest City",
          description: "Export Nearest City",
          displayOrder: 42,
        },

        //ANSWER TYPE
        {
          parent: "master",
          typeId: 230, //WEB
          name: "answer-type",
          displayName: "Answer Type",
          description: "Answer Type",
          displayOrder: 20,
        },
        {
          parent: "answer-type",
          typeId: 230, //WEB
          name: "add-answer-type",
          displayName: "Add",
          description: "Add Answer Type",
          displayOrder: 1,
        },
        {
          parent: "answer-type",
          typeId: 230, //WEB
          name: "edit-answer-type",
          displayName: "Edit",
          description: "Edit Answer Type",
          displayOrder: 2,
        },
        {
          parent: "answer-type",
          typeId: 230, //WEB
          name: "delete-answer-type",
          displayName: "Delete",
          description: "Delete Answer Type",
          displayOrder: 3,
        },
        {
          parent: "answer-type",
          typeId: 230, //WEB
          name: "update-status-answer-type",
          displayName: "Update Status",
          description: "Update Status Answer Type",
          displayOrder: 4,
        },

        //ADMIN
        {
          parent: null,
          typeId: 230, //WEB
          name: "admin",
          displayName: "Admin",
          description: null,
          displayOrder: 2,
        },

        //DEALER
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "dealer",
          displayName: "Dealer",
          description: "Dealer Master",
          displayOrder: 1,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "add-dealer",
          displayName: "Add",
          description: "Add Dealer",
          displayOrder: 1,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "edit-dealer",
          displayName: "Edit",
          description: "Edit Dealer",
          displayOrder: 2,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "delete-dealer",
          displayName: "Delete",
          description: "Delete Dealer",
          displayOrder: 3,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "update-status-dealer",
          displayName: "Update Status",
          description: "Update Status Dealer",
          displayOrder: 4,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "view-dealer",
          displayName: "View",
          description: "View Dealer",
          displayOrder: 5,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "import-dealer",
          displayName: "Import",
          description: "Import Dealer",
          displayOrder: 6,
        },
        {
          parent: "dealer",
          typeId: 230, //WEB
          name: "export-dealer",
          displayName: "Export",
          description: "Export Dealer",
          displayOrder: 7,
        },

        //ROLE
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "role",
          displayName: "Role",
          description: "Role Master",
          displayOrder: 2,
        },
        {
          parent: "role",
          typeId: 230, //WEB
          name: "add-role",
          displayName: "Add",
          description: "Add Role",
          displayOrder: 1,
        },
        {
          parent: "role",
          typeId: 230, //WEB
          name: "edit-role",
          displayName: "Edit",
          description: "Edit Role",
          displayOrder: 2,
        },
        {
          parent: "role",
          typeId: 230, //WEB
          name: "delete-role",
          displayName: "Delete",
          description: "Delete Role",
          displayOrder: 3,
        },
        {
          parent: "role",
          typeId: 230, //WEB
          name: "update-status-role",
          displayName: "Update Status",
          description: "Update Status Role",
          displayOrder: 4,
        },

        //USER
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "user",
          displayName: "User",
          description: "User Master",
          displayOrder: 3,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "add-user",
          displayName: "Add",
          description: "Add User",
          displayOrder: 1,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "edit-user",
          displayName: "Edit",
          description: "Edit User",
          displayOrder: 2,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "delete-user",
          displayName: "Delete",
          description: "Delete User",
          displayOrder: 3,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "update-status-user",
          displayName: "Update Status",
          description: "Update Status User",
          displayOrder: 4,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "import-user",
          displayName: "Import",
          description: "Import User",
          displayOrder: 5,
        },
        {
          parent: "user",
          typeId: 230, //WEB
          name: "export-user",
          displayName: "Export",
          description: "Export User",
          displayOrder: 6,
        },

        //ASP
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "asp",
          displayName: "ASP",
          description: "ASP Master",
          displayOrder: 4,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "add-asp",
          displayName: "Add",
          description: "Add ASP",
          displayOrder: 1,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "edit-asp",
          displayName: "Edit",
          description: "Edit ASP",
          displayOrder: 2,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "delete-asp",
          displayName: "Delete",
          description: "Delete ASP",
          displayOrder: 3,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "update-status-asp",
          displayName: "Update Status",
          description: "Update Status ASP",
          displayOrder: 4,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "view-asp",
          displayName: "View",
          description: "View ASP",
          displayOrder: 5,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "import-asp",
          displayName: "Import",
          description: "Import ASP",
          displayOrder: 6,
        },
        {
          parent: "asp",
          typeId: 230, //WEB
          name: "export-asp",
          displayName: "Export",
          description: "Export ASP",
          displayOrder: 7,
        },

        //ASP MECHANIC
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "asp-mechanic",
          displayName: "ASP Mechanic",
          description: "ASP Mechanic",
          displayOrder: 5,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "add-asp-mechanic",
          displayName: "Add",
          description: "Add ASP Mechanic",
          displayOrder: 1,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "edit-asp-mechanic",
          displayName: "Edit",
          description: "Edit ASP Mechanic",
          displayOrder: 2,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "delete-asp-mechanic",
          displayName: "Delete",
          description: "Delete ASP Mechanic",
          displayOrder: 3,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "update-status-asp-mechanic",
          displayName: "Update Status",
          description: "Update Status ASP Mechanic",
          displayOrder: 4,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "view-asp-mechanic",
          displayName: "View",
          description: "View ASP Mechanic",
          displayOrder: 5,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "import-asp-mechanic",
          displayName: "Import",
          description: "Import ASP Mechanic",
          displayOrder: 6,
        },
        {
          parent: "asp-mechanic",
          typeId: 230, //WEB
          name: "export-asp-mechanic",
          displayName: "Export",
          description: "Export ASP Mechanic",
          displayOrder: 7,
        },

        //COCO VEHICLE
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "coco-vehicle",
          displayName: "COCO Vehicle",
          description: "COCO Vehicle",

          displayOrder: 6,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "add-coco-vehicle",
          displayName: "Add",
          description: "Add COCO Vehicle",
          displayOrder: 1,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "edit-coco-vehicle",
          displayName: "Edit",
          description: "Edit COCO Vehicle",
          displayOrder: 2,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "delete-coco-vehicle",
          displayName: "Delete",
          description: "Delete COCO Vehicle",
          displayOrder: 3,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "update-status-coco-vehicle",
          displayName: "Update Status",
          description: "Update Status COCO Vehicle",
          displayOrder: 4,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "view-coco-vehicle",
          displayName: "View",
          description: "View COCO Vehicle",
          displayOrder: 5,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "import-coco-vehicle",
          displayName: "Import",
          description: "Import COCO Vehicle",
          displayOrder: 6,
        },
        {
          parent: "coco-vehicle",
          typeId: 230, //WEB
          name: "export-coco-vehicle",
          displayName: "Export",
          description: "Export COCO Vehicle",
          displayOrder: 7,
        },

        //COCO VEHICLE HELPER
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "coco-vehicle-helper",
          displayName: "COCO Vehicle Helper",
          description: "COCO Vehicle Helper",

          displayOrder: 7,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "add-coco-vehicle-helper",
          displayName: "Add",
          description: "Add COCO Vehicle Helper",
          displayOrder: 1,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "edit-coco-vehicle-helper",
          displayName: "Edit",
          description: "Edit COCO Vehicle Helper",
          displayOrder: 2,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "delete-coco-vehicle-helper",
          displayName: "Delete",
          description: "Delete COCO Vehicle Helper",
          displayOrder: 3,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "update-status-coco-vehicle-helper",
          displayName: "Update Status",
          description: "Update Status COCO Vehicle Helper",
          displayOrder: 4,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "view-coco-vehicle-helper",
          displayName: "View",
          description: "View COCO Vehicle Helper",
          displayOrder: 5,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "import-coco-vehicle-helper",
          displayName: "Import",
          description: "Import COCO Vehicle Helper",
          displayOrder: 6,
        },
        {
          parent: "coco-vehicle-helper",
          typeId: 230, //WEB
          name: "export-coco-vehicle-helper",
          displayName: "Export",
          description: "Export COCO Vehicle Helper",
          displayOrder: 7,
        },

        //SERVICE ORG MASTER
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "service-organization",
          displayName: "Service Organization",
          description: "Service Organization",

          displayOrder: 8,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "add-service-organization",
          displayName: "Add",
          description: "Add Service Organization",
          displayOrder: 1,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "edit-service-organization",
          displayName: "Edit",
          description: "Edit Service Organization",
          displayOrder: 2,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "delete-service-organization",
          displayName: "Delete",
          description: "Delete Service Organization",
          displayOrder: 3,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "update-status-service-organization",
          displayName: "Update Status",
          description: "Update Status Service Organization",
          displayOrder: 4,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "import-service-organization",
          displayName: "Import",
          description: "Import Service Organization",
          displayOrder: 5,
        },
        {
          parent: "service-organization",
          typeId: 230, //WEB
          name: "export-service-organization",
          displayName: "Export",
          description: "Export Service Organization",
          displayOrder: 6,
        },

        //CALL CENTER
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "call-center",
          displayName: "Call Center",
          description: "Call Center",
          displayOrder: 9,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "add-call-center",
          displayName: "Add",
          description: "Add Call Center",
          displayOrder: 1,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "edit-call-center",
          displayName: "Edit",
          description: "Edit Call Center",
          displayOrder: 2,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "delete-call-center",
          displayName: "Delete",
          description: "Delete Call Center",
          displayOrder: 3,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "update-status-call-center",
          displayName: "Update Status",
          description: "Update Status Call Center",
          displayOrder: 4,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "import-call-center",
          displayName: "Import",
          description: "Import Call Center",
          displayOrder: 5,
        },
        {
          parent: "call-center",
          typeId: 230, //WEB
          name: "export-call-center",
          displayName: "Export",
          description: "Export Call Center",
          displayOrder: 6,
        },

        //SLA SETTINGS
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "sla-setting",
          displayName: "SLA Setting",
          description: "SLA Setting",
          displayOrder: 10,
        },
        {
          parent: "sla-setting",
          typeId: 230, //WEB
          name: "add-sla-setting",
          displayName: "Add",
          description: "Add SLA Setting",
          displayOrder: 1,
        },
        {
          parent: "sla-setting",
          typeId: 230, //WEB
          name: "edit-sla-setting",
          displayName: "Edit",
          description: "Edit SLA Setting",
          displayOrder: 2,
        },
        {
          parent: "sla-setting",
          typeId: 230, //WEB
          name: "delete-sla-setting",
          displayName: "Delete",
          description: "Delete SLA Setting",
          displayOrder: 3,
        },
        {
          parent: "sla-setting",
          typeId: 230, //WEB
          name: "update-status-sla-setting",
          displayName: "Update Status",
          description: "Update Status SLA Setting",
          displayOrder: 4,
        },

        //CLIENT
        {
          parent: null,
          typeId: 230, //WEB
          name: "client",
          displayName: "Client",
          description: "Client",
          displayOrder: 3,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "add-client",
          displayName: "Add",
          description: "Add Client",
          displayOrder: 1,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "edit-client",
          displayName: "Edit",
          description: "Edit Client",
          displayOrder: 2,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "delete-client",
          displayName: "Delete",
          description: "Delete Client",
          displayOrder: 3,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "update-status-client",
          displayName: "Update Status",
          description: "Update Status Client",
          displayOrder: 4,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "view-client",
          displayName: "View",
          description: "View Client",
          displayOrder: 5,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "import-client",
          displayName: "Import",
          description: "Import Client",
          displayOrder: 6,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "export-client",
          displayName: "Export",
          description: "Export Client",
          displayOrder: 7,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "import-service-entitlement",
          displayName: "Import Service Entitlement",
          description: "Import Service Entitlement",
          displayOrder: 8,
        },
        {
          parent: "client",
          typeId: 230, //WEB
          name: "export-service-entitlement",
          displayName: "Export Service Entitlement",
          description: "Export Service Entitlement",
          displayOrder: 9,
        },

        //DELIVERY REQUEST REPORT SETTINGS
        {
          parent: "admin",
          typeId: 230, //WEB
          name: "delivery-request-report-setting",
          displayName: "Delivery Request Report Setting",
          description: "Delivery Request Report Setting Master",

          displayOrder: 11,
        },
        {
          parent: "delivery-request-report-setting",
          typeId: 230, //WEB
          name: "add-delivery-request-report-setting",
          displayName: "Add",
          description: "Add Delivery Request Report Setting",
          displayOrder: 1,
        },
        {
          parent: "delivery-request-report-setting",
          typeId: 230, //WEB
          name: "edit-delivery-request-report-setting",
          displayName: "Edit",
          description: "Edit Delivery Request Report Setting",
          displayOrder: 2,
        },
        {
          parent: "delivery-request-report-setting",
          typeId: 230, //WEB
          name: "delete-delivery-request-report-setting",
          displayName: "Delete",
          description: "Delete Delivery Request Report Setting",
          displayOrder: 3,
        },

        //ACTIVE DELIVERY REQUESTS
        {
          parent: null,
          typeId: 231, //MOBILE
          name: "active-delivery-request-mb",
          displayName: "Active Delivery Request",
          description: "Active Delivery Request list for ASP",
          displayOrder: 4,
        },

        //INPROGRESS DELIVERY REQUESTS
        {
          parent: null,
          typeId: 231, //MOBILE
          name: "inprogress-delivery-request-mb",
          displayName: "Inprogress Delivery Request",
          description: "Inprogress Delivery Request list for ASP",
          displayOrder: 5,
        },

        //ONGOING DELIVERY REQUESTS
        {
          parent: null,
          typeId: 231, //MOBILE
          name: "ongoing-delivery-request-mb",
          displayName: "Ongoing Delivery Request",
          description: "Ongoing Delivery Request list for ASP Mechanics",
          displayOrder: 6,
        },

        //COMPLETED DELIVERY REQUESTS
        {
          parent: null,
          typeId: 231, //MOBILE
          name: "completed-delivery-request-mb",
          displayName: "Completed Delivery Request",
          description: "Completed Delivery Request list for ASP Mechanics",
          displayOrder: 7,
        },

        //DELIVERY REQUESTS LIST
        {
          parent: null,
          typeId: 231, //MOBILE
          name: "delivery-request-mb",
          displayName: "Delivery Request",
          description: "Delivery Request list for ASP and ASP Mechanics",
          displayOrder: 8,
        },
        {
          parent: "delivery-request-mb",
          typeId: 231, //MOBILE
          name: "own-driver-delivery-request-mb",
          displayName: "Own Drivers",
          description: "Own Drivers Delivery Requests",
          displayOrder: 1,
        },
        {
          parent: "delivery-request-mb",
          typeId: 231, //MOBILE
          name: "own-delivery-request-mb",
          displayName: "Own",
          description: "Own Delivery Requests",
          displayOrder: 2,
        },
        {
          parent: "delivery-request-mb",
          typeId: 231, //MOBILE
          name: "view-delivery-request-mb",
          displayName: "View",
          description: "View Delivery Requests",
          displayOrder: 3,
        },

        //RSA CRM WEB PERMISSIONS
        {
          parent: null,
          typeId: 230, //WEB
          name: "rsa-crm-web",
          displayName: "RSA CRM",
          description: "RSA CRM Web Permissions",
          displayOrder: 4,
        },
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "cases-web",
          displayName: "Cases",
          description: "Cases",
          displayOrder: 1,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-web",
          displayName: "Case List",
          description: "Case List",
          displayOrder: 1,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-view-all-web",
          displayName: "Case List View All",
          description: "Case List View All",
          displayOrder: 2,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-agent-view-own-web",
          displayName: "Case List Agent View Own",
          description: "Case List Agent View Own",
          displayOrder: 3,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-view-web",
          displayName: "Case View",
          description: "Case View",
          displayOrder: 4,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-web",
          displayName: "Sub Service List",
          description: "Sub Service List",
          displayOrder: 5,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-view-all-web",
          displayName: "Sub Service List View All",
          description: "Sub Service List View All",
          displayOrder: 6,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-agent-view-own-web",
          displayName: "Sub Service List Agent View Own",
          description: "Sub Service List Agent View Own",
          displayOrder: 7,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-view-web",
          displayName: "Sub Service View",
          description: "Sub Service View",
          displayOrder: 8,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-web",
          displayName: "Reimbursement List",
          description: "Reimbursement List",
          displayOrder: 9,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-view-all-web",
          displayName: "Reimbursement List View All",
          description: "Reimbursement List View All",
          displayOrder: 10,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-agent-view-own-web",
          displayName: "Reimbursement List Agent View Own",
          description: "Reimbursement List Agent View Own",
          displayOrder: 11,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-add-service-web",
          displayName: "Add Service",
          description: "Add Service",
          displayOrder: 12,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-send-accidental-document-link-web",
          displayName: "Send Accidental Document Link",
          description: "Send Accidental Document Link",
          displayOrder: 13,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-upload-accidental-document-web",
          displayName: "Upload Accidental Document",
          description: "Upload Accidental Document",
          displayOrder: 14,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-map-reimbursement-web",
          displayName: "Map Reimbursement",
          description: "Map Reimbursement",
          displayOrder: 15,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-status-change-web",
          displayName: "Activity Status Change",
          description: "Activity Status Change",
          displayOrder: 16,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-update-reimbursement-service-detail-web",
          displayName: "Update Reimbursement Service Detail",
          description: "Update Reimbursement Service Detail",
          displayOrder: 17,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-reimbursement-update-detail-web",
          displayName: "Update Reimbursement Detail",
          description: "Update Reimbursement Detail",
          displayOrder: 18,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-reimbursement-status-change-web",
          displayName: "Change Reimbursement Status",
          description: "Change Reimbursement Status",
          displayOrder: 19,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "activity-add-interaction-web",
          displayName: "Add Interaction",
          description: "Add Interaction",
          displayOrder: 20,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "send-notification-web",
          displayName: "Send Notification",
          description: "Send Notification",
          displayOrder: 21,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "upgrade-policy-web",
          displayName: "Upgrade Policy",
          description: "Upgrade Policy",
          displayOrder: 22,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "add-policy-web",
          displayName: "Add Policy",
          description: "Add Policy",
          displayOrder: 23,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "edit-policy-web",
          displayName: "Edit Policy",
          description: "Edit Policy",
          displayOrder: 24,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "edit-breakdown-location-web",
          displayName: "Edit Breakdown Location",
          description: "Edit Breakdown Location",
          displayOrder: 25,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "edit-drop-location-web",
          displayName: "Edit Drop Location",
          description: "Edit Drop Location",
          displayOrder: 26,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "add-inventory-web",
          displayName: "Add Inventory",
          description: "Add Inventory",
          displayOrder: 27,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "edit-inventory-web",
          displayName: "Edit Inventory",
          description: "Edit Inventory",
          displayOrder: 28,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "add-reminder-web",
          displayName: "Add Reminder",
          description: "Add Reminder",
          displayOrder: 29,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-close-web",
          displayName: "Case Close",
          description: "Case Close",
          displayOrder: 30,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-cancel-web",
          displayName: "Case Cancel",
          description: "Case Cancel",
          displayOrder: 31,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "agent-assign-manual-web",
          displayName: "Agent Assign Manual",
          description: "Agent Assign Manual",
          displayOrder: 32,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "asp-activity-status-change-web",
          displayName: "Asp Activity Status Change",
          description: "Asp Activity Status Change",
          displayOrder: 33,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "pick-service-web",
          displayName: "Pick Service",
          description: "Pick Service",
          displayOrder: 34,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-team-leader-agents-own-web",
          displayName: "Case List Team Leader Agents Own",
          description: "Case List Team Leader Agents Own",
          displayOrder: 35,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-bo-head-own-web",
          displayName: "Case List BO Head Own",
          description: "Case List BO Head Own",
          displayOrder: 36,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-network-head-own-web",
          displayName: "Case List Network Head Own",
          description: "Case List Network Head Own",
          displayOrder: 37,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-customer-experience-head-own-web",
          displayName: "Case List Customer Experience Head Own",
          description: "Case List Customer Experience Head Own",
          displayOrder: 38,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-command-centre-head-own-web",
          displayName: "Case List Command Centre Head Own",
          description: "Case List Command Centre Head Own",
          displayOrder: 39,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-service-head-own-web",
          displayName: "Case List Service Head Own",
          description: "Case List Service Head Own",
          displayOrder: 40,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-call-centre-manager-own-web",
          displayName: "Case List Call Centre Manager Own",
          description: "Case List Call Centre Manager Own",
          displayOrder: 41,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-call-centre-head-own-web",
          displayName: "Case List Call Centre Head Own",
          description: "Case List Call Centre Head Own",
          displayOrder: 42,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-tvs-spoc-own-web",
          displayName: "Case List Tvs Spoc Own",
          description: "Case List Tvs Spoc Own",
          displayOrder: 43,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "case-list-sme-own-web",
          displayName: "Case List SME Own",
          description: "Case List SME Own",
          displayOrder: 44,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-team-leader-agents-own-web",
          displayName: "Sub Service List Team Leader Agents Own",
          description: "Sub Service List Team Leader Agents Own",
          displayOrder: 45,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-bo-head-own-web",
          displayName: "Sub Service List BO Head Own",
          description: "Sub Service List BO Head Own",
          displayOrder: 46,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-network-head-own-web",
          displayName: "Sub Service List Network Head Own",
          description: "Sub Service List Network Head Own",
          displayOrder: 47,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-customer-experience-head-own-web",
          displayName: "Sub Service List Customer Experience Head Own",
          description: "Sub Service List Customer Experience Head Own",
          displayOrder: 48,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-command-centre-head-own-web",
          displayName: "Sub Service List Command Centre Head Own",
          description: "Sub Service List Command Centre Head Own",
          displayOrder: 49,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-service-head-own-web",
          displayName: "Sub Service List Service Head Own",
          description: "Sub Service List Service Head Own",
          displayOrder: 50,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-call-centre-manager-own-web",
          displayName: "Sub Service List Call Centre Manager Own",
          description: "Sub Service List Call Centre Manager Own",
          displayOrder: 51,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-call-centre-head-own-web",
          displayName: "Sub Service List Call Centre Head Own",
          description: "Sub Service List Call Centre Head Own",
          displayOrder: 52,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-tvs-spoc-own-web",
          displayName: "Sub Service List Tvs Spoc Own",
          description: "Sub Service List Tvs Spoc Own",
          displayOrder: 53,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "sub-service-list-sme-own-web",
          displayName: "Sub Service List SME Own",
          description: "Sub Service List SME Own",
          displayOrder: 54,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-team-leader-agents-own-web",
          displayName: "Reimbursement List Team Leader Agents Own",
          description: "Reimbursement List Team Leader Agents Own",
          displayOrder: 55,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-bo-head-own-web",
          displayName: "Reimbursement List BO Head Own",
          description: "Reimbursement List BO Head Own",
          displayOrder: 56,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-network-head-own-web",
          displayName: "Reimbursement List Network Head Own",
          description: "Reimbursement List Network Head Own",
          displayOrder: 57,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-customer-experience-head-own-web",
          displayName: "Reimbursement List Customer Experience Head Own",
          description: "Reimbursement List Customer Experience Head Own",
          displayOrder: 58,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-command-centre-head-own-web",
          displayName: "Reimbursement List Command Centre Head Own",
          description: "Reimbursement List Command Centre Head Own",
          displayOrder: 59,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-service-head-own-web",
          displayName: "Reimbursement List Service Head Own",
          description: "Reimbursement List Service Head Own",
          displayOrder: 60,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-call-centre-manager-own-web",
          displayName: "Reimbursement List Call Centre Manager Own",
          description: "Reimbursement List Call Centre Manager Own",
          displayOrder: 61,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-call-centre-head-own-web",
          displayName: "Reimbursement List Call Centre Head Own",
          description: "Reimbursement List Call Centre Head Own",
          displayOrder: 62,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-tvs-spoc-own-web",
          displayName: "Reimbursement List Tvs Spoc Own",
          description: "Reimbursement List Tvs Spoc Own",
          displayOrder: 63,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-list-sme-own-web",
          displayName: "Reimbursement List SME Own",
          description: "Reimbursement List SME Own",
          displayOrder: 64,
        },

        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "reimbursement-view-web",
          displayName: "Reimbursement View",
          description: "Reimbursement View",
          displayOrder: 65,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "psf-cases",
          displayName: "PSF Cases",
          description: "PSF Cases",
          displayOrder: 66,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "psf-case-view-all",
          displayName: "PSF Case View All",
          description: "PSF Case View All",
          displayOrder: 67,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "psf-case-view",
          displayName: "PSF Case View",
          description: "PSF Case View",
          displayOrder: 68,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "psf-collect",
          displayName: "PSF Collect",
          description: "PSF Collect",
          displayOrder: 69,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-web",
          displayName: "Refund Cases List",
          description: "Refund Cases List",
          displayOrder: 70,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-view-all-web",
          displayName: "Refund Cases List View All",
          description: "Refund Cases List View All",
          displayOrder: 71,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-agent-view-own-web",
          displayName: "Refund Cases List Agent View Own",
          description: "Refund Cases List Agent View Own",
          displayOrder: 72,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-team-leader-agents-own-web",
          displayName: "Refund Cases List Team Leader Agents Own",
          description: "Refund Cases List Team Leader Agents Own",
          displayOrder: 73,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-bo-head-own-web",
          displayName: "Refund Cases List BO Head Own",
          description: "Refund Cases List BO Head Own",
          displayOrder: 74,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-network-head-own-web",
          displayName: "Refund Cases List Network Head Own",
          description: "Refund Cases List Network Head Own",
          displayOrder: 75,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-customer-experience-head-own-web",
          displayName: "Refund Cases List Customer Experience Head Own",
          description: "Refund Cases List Customer Experience Head Own",
          displayOrder: 76,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-command-centre-head-own-web",
          displayName: "Refund Cases List Command Centre Head Own",
          description: "Refund Cases List Command Centre Head Own",
          displayOrder: 77,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-service-head-own-web",
          displayName: "Refund Cases List Service Head Own",
          description: "Refund Cases List Service Head Own",
          displayOrder: 78,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-call-centre-manager-own-web",
          displayName: "Refund Cases List Call Centre Manager Own",
          description: "Refund Cases List Call Centre Manager Own",
          displayOrder: 79,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-call-centre-head-own-web",
          displayName: "Refund Cases List Call Centre Head Own",
          description: "Refund Cases List Call Centre Head Own",
          displayOrder: 80,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-tvs-spoc-own-web",
          displayName: "Refund Cases List Tvs Spoc Own",
          description: "Refund Cases List Tvs Spoc Own",
          displayOrder: 81,
        },
        {
          parent: "cases-web",
          typeId: 230, //WEB
          name: "refund-cases-list-sme-own-web",
          displayName: "Refund Cases List SME Own",
          description: "Refund Cases List SME Own",
          displayOrder: 82,
        },

        //HOME
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "home",
          displayName: "Home",
          description: "Home",
          displayOrder: 2,
        },
        {
          parent: "home",
          typeId: 230, //WEB
          name: "call-initiation-creation",
          displayName: "Call Initiation Creation",
          description: "Call Initiation Creation",
          displayOrder: 1,
        },
        // {
        //   parent: "home",
        //   typeId: 230, //WEB
        //   name: "create-case",
        //   displayName: "Create Case",
        //   description: "Create Case",
        //   displayOrder: 2,
        // },

        {
          parent: "home",
          typeId: 230, //WEB
          name: "agent-ongoing-cases-web",
          displayName: "Agent Ongoing Cases",
          description: "Agent Ongoing Cases",
          displayOrder: 3,
        },

        //QUICK SEARCH
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "quick-search",
          displayName: "Quick Search",
          description: "Quick Search",
          displayOrder: 3,
        },

        //CALL INITIATION
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "call-initiation",
          displayName: "Call Initiation",
          description: "Call Initiation",
          displayOrder: 4,
        },
        {
          parent: "call-initiation",
          typeId: 230, //WEB
          name: "call-initiation-view-all",
          displayName: "Call Initiation View All",
          description: "Call Initiation View All",
          displayOrder: 1,
        },
        {
          parent: "call-initiation",
          typeId: 230, //WEB
          name: "call-initiation-view-own",
          displayName: "Call Initiation View Own",
          description: "Call Initiation View Own",
          displayOrder: 2,
        },
        {
          parent: "call-initiation",
          typeId: 230, //WEB
          name: "call-initiation-update",
          displayName: "Call Initiation Update",
          description: "Call Initiation Update",
          displayOrder: 3,
        },
        {
          parent: "call-initiation",
          typeId: 230, //WEB
          name: "call-initiation-export",
          displayName: "Call Initiation Export",
          description: "Call Initiation Export",
          displayOrder: 4,
        },

        //NOTIFICATIONS
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "notifications-web",
          displayName: "Notifications",
          description: "Notifications",
          displayOrder: 5,
        },

        //REPORTS
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "reports-web",
          displayName: "Reports",
          description: "Reports",
          displayOrder: 6,
        },

        //MAP VIEW
        {
          parent: "rsa-crm-web",
          typeId: 230, //WEB
          name: "map-view-web",
          displayName: "Map View",
          description: "Map View",
          displayOrder: 7,
        },
      ];

      for (const permissionVal of permissions) {
        let parentId = null;
        if (permissionVal.parent) {
          const parentPermissionExists: any = await Permission.findOne({
            attributes: ["id"],
            where: {
              name: permissionVal.parent,
            },
            paranoid: false,
          });
          if (parentPermissionExists) {
            parentId = parentPermissionExists.id;
          }
        }

        const permissionExists: any = await Permission.findOne({
          attributes: ["id"],
          where: {
            name: permissionVal.name,
          },
          paranoid: false,
        });

        const details = {
          parentId: parentId,
          typeId: permissionVal.typeId,
          name: permissionVal.name,
          displayName: permissionVal.displayName,
          description: permissionVal.description,
          displayOrder: permissionVal.displayOrder,
        };

        if (permissionExists) {
          //Update
          await Permission.update(details, {
            where: {
              id: permissionExists.id,
            },
          });
        } else {
          //Create
          await Permission.create(details);
        }
      }

      return res.status(200).json({
        success: true,
        message: "Seeders Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async permissionRoleSeeder(req: any, res: any) {
    try {
      const permissionRoles = [
        //SUPER ADMIN PERMISSIONS
        {
          permission: "admin",
          role: "Super Admin",
        },

        //DEALER
        {
          permission: "dealer",
          role: "Super Admin",
        },
        {
          permission: "add-dealer",
          role: "Super Admin",
        },
        {
          permission: "edit-dealer",
          role: "Super Admin",
        },
        {
          permission: "delete-dealer",
          role: "Super Admin",
        },
        {
          permission: "update-status-dealer",
          role: "Super Admin",
        },
        {
          permission: "view-dealer",
          role: "Super Admin",
        },
        {
          permission: "import-dealer",
          role: "Super Admin",
        },
        {
          permission: "export-dealer",
          role: "Super Admin",
        },

        //ROLE
        {
          permission: "role",
          role: "Super Admin",
        },
        {
          permission: "add-role",
          role: "Super Admin",
        },
        {
          permission: "edit-role",
          role: "Super Admin",
        },
        {
          permission: "delete-role",
          role: "Super Admin",
        },
        {
          permission: "update-status-role",
          role: "Super Admin",
        },

        //USER
        {
          permission: "user",
          role: "Super Admin",
        },
        {
          permission: "add-user",
          role: "Super Admin",
        },
        {
          permission: "edit-user",
          role: "Super Admin",
        },
        {
          permission: "delete-user",
          role: "Super Admin",
        },
        {
          permission: "update-status-user",
          role: "Super Admin",
        },
        {
          permission: "import-user",
          role: "Super Admin",
        },
        {
          permission: "export-user",
          role: "Super Admin",
        },

        //ASP
        {
          permission: "asp",
          role: "Super Admin",
        },
        {
          permission: "add-asp",
          role: "Super Admin",
        },
        {
          permission: "edit-asp",
          role: "Super Admin",
        },
        {
          permission: "delete-asp",
          role: "Super Admin",
        },
        {
          permission: "update-status-asp",
          role: "Super Admin",
        },
        {
          permission: "view-asp",
          role: "Super Admin",
        },
        {
          permission: "import-asp",
          role: "Super Admin",
        },
        {
          permission: "export-asp",
          role: "Super Admin",
        },

        //ASP MECHANIC
        {
          permission: "asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "add-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "edit-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "delete-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "update-status-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "view-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "import-asp-mechanic",
          role: "Super Admin",
        },
        {
          permission: "export-asp-mechanic",
          role: "Super Admin",
        },

        //COCO VEHICLE
        {
          permission: "coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "add-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "edit-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "delete-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "update-status-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "view-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "import-coco-vehicle",
          role: "Super Admin",
        },
        {
          permission: "export-coco-vehicle",
          role: "Super Admin",
        },

        //COCO VEHICLE HELPER
        {
          permission: "coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "add-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "edit-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "delete-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "update-status-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "view-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "import-coco-vehicle-helper",
          role: "Super Admin",
        },
        {
          permission: "export-coco-vehicle-helper",
          role: "Super Admin",
        },

        //SERVICE ORGANIZATION
        {
          permission: "service-organization",
          role: "Super Admin",
        },
        {
          permission: "add-service-organization",
          role: "Super Admin",
        },
        {
          permission: "edit-service-organization",
          role: "Super Admin",
        },
        {
          permission: "delete-service-organization",
          role: "Super Admin",
        },
        {
          permission: "update-status-service-organization",
          role: "Super Admin",
        },
        {
          permission: "import-service-organization",
          role: "Super Admin",
        },
        {
          permission: "export-service-organization",
          role: "Super Admin",
        },

        //CALL CENTER
        {
          permission: "call-center",
          role: "Super Admin",
        },
        {
          permission: "add-call-center",
          role: "Super Admin",
        },
        {
          permission: "edit-call-center",
          role: "Super Admin",
        },
        {
          permission: "delete-call-center",
          role: "Super Admin",
        },
        {
          permission: "update-status-call-center",
          role: "Super Admin",
        },
        {
          permission: "import-call-center",
          role: "Super Admin",
        },
        {
          permission: "export-call-center",
          role: "Super Admin",
        },

        //SLA SETTING
        {
          permission: "sla-setting",
          role: "Super Admin",
        },
        {
          permission: "add-sla-setting",
          role: "Super Admin",
        },
        {
          permission: "edit-sla-setting",
          role: "Super Admin",
        },
        {
          permission: "delete-sla-setting",
          role: "Super Admin",
        },
        {
          permission: "update-status-sla-setting",
          role: "Super Admin",
        },

        //DELIVERY REQUEST REPORT SETTING
        {
          permission: "delivery-request-report-setting",
          role: "Super Admin",
        },
        {
          permission: "add-delivery-request-report-setting",
          role: "Super Admin",
        },
        {
          permission: "edit-delivery-request-report-setting",
          role: "Super Admin",
        },
        {
          permission: "delete-delivery-request-report-setting",
          role: "Super Admin",
        },

        {
          permission: "master",
          role: "Super Admin",
        },

        //VEHICLE MAKE
        {
          permission: "vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "add-vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "edit-vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "delete-vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "update-status-vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "import-vehicle-make",
          role: "Super Admin",
        },
        {
          permission: "export-vehicle-make",
          role: "Super Admin",
        },

        //VEHICLE MODEL
        {
          permission: "vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "add-vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "edit-vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "delete-vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "update-status-vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "import-vehicle-model",
          role: "Super Admin",
        },
        {
          permission: "export-vehicle-model",
          role: "Super Admin",
        },

        //VEHICLE TYPE
        {
          permission: "vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "add-vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "edit-vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "delete-vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "update-status-vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "import-vehicle-type",
          role: "Super Admin",
        },
        {
          permission: "export-vehicle-type",
          role: "Super Admin",
        },

        //ASP ACTIVITY REJECT REASON
        {
          permission: "asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "add-asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "import-asp-activity-reject-reason",
          role: "Super Admin",
        },
        {
          permission: "export-asp-activity-reject-reason",
          role: "Super Admin",
        },

        //CASE SUBJECT
        {
          permission: "case-subject",
          role: "Super Admin",
        },
        {
          permission: "add-case-subject",
          role: "Super Admin",
        },
        {
          permission: "edit-case-subject",
          role: "Super Admin",
        },
        {
          permission: "delete-case-subject",
          role: "Super Admin",
        },
        {
          permission: "update-status-case-subject",
          role: "Super Admin",
        },
        {
          permission: "import-case-subject",
          role: "Super Admin",
        },
        {
          permission: "export-case-subject",
          role: "Super Admin",
        },

        //ANSWER TYPE
        {
          permission: "answer-type",
          role: "Super Admin",
        },
        {
          permission: "add-answer-type",
          role: "Super Admin",
        },
        {
          permission: "edit-answer-type",
          role: "Super Admin",
        },
        {
          permission: "delete-answer-type",
          role: "Super Admin",
        },
        {
          permission: "update-status-answer-type",
          role: "Super Admin",
        },

        //SUB SERVICE
        {
          permission: "sub-service",
          role: "Super Admin",
        },
        {
          permission: "add-sub-service",
          role: "Super Admin",
        },
        {
          permission: "edit-sub-service",
          role: "Super Admin",
        },
        {
          permission: "delete-sub-service",
          role: "Super Admin",
        },
        {
          permission: "update-status-sub-service",
          role: "Super Admin",
        },
        {
          permission: "import-sub-service",
          role: "Super Admin",
        },
        {
          permission: "export-sub-service",
          role: "Super Admin",
        },

        //SLA REASON
        {
          permission: "sla-reason",
          role: "Super Admin",
        },
        {
          permission: "add-sla-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-sla-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-sla-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-sla-reason",
          role: "Super Admin",
        },
        {
          permission: "import-sla-reason",
          role: "Super Admin",
        },
        {
          permission: "export-sla-reason",
          role: "Super Admin",
        },

        //ESCALATION REASON
        {
          permission: "escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "add-escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "import-escalation-reason",
          role: "Super Admin",
        },
        {
          permission: "export-escalation-reason",
          role: "Super Admin",
        },

        //SYSTEM ISSUE REASON
        {
          permission: "system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "add-system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "import-system-issue-reason",
          role: "Super Admin",
        },
        {
          permission: "export-system-issue-reason",
          role: "Super Admin",
        },

        //LANGUAGE
        {
          permission: "language",
          role: "Super Admin",
        },
        {
          permission: "add-language",
          role: "Super Admin",
        },
        {
          permission: "edit-language",
          role: "Super Admin",
        },
        {
          permission: "delete-language",
          role: "Super Admin",
        },
        {
          permission: "update-status-language",
          role: "Super Admin",
        },
        {
          permission: "import-language",
          role: "Super Admin",
        },
        {
          permission: "export-language",
          role: "Super Admin",
        },

        //ASP REJECTED CC DETAIL REASON
        {
          permission: "asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "add-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "import-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },
        {
          permission: "export-asp-rejected-cc-detail-reason",
          role: "Super Admin",
        },

        //CONDITION OF VEHICLE
        {
          permission: "condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "add-condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "edit-condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "delete-condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "update-status-condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "import-condition-of-vehicle",
          role: "Super Admin",
        },
        {
          permission: "export-condition-of-vehicle",
          role: "Super Admin",
        },

        //MANUAL LOCATION REASON
        {
          permission: "manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "add-manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "import-manual-location-reason",
          role: "Super Admin",
        },
        {
          permission: "export-manual-location-reason",
          role: "Super Admin",
        },

        //CASE CANCEL REASON
        {
          permission: "case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "add-case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "import-case-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "export-case-cancel-reason",
          role: "Super Admin",
        },

        //POLICY PREMIUM
        {
          permission: "policy-premium",
          role: "Super Admin",
        },
        {
          permission: "add-policy-premium",
          role: "Super Admin",
        },
        {
          permission: "edit-policy-premium",
          role: "Super Admin",
        },
        {
          permission: "delete-policy-premium",
          role: "Super Admin",
        },
        {
          permission: "update-status-policy-premium",
          role: "Super Admin",
        },
        {
          permission: "import-policy-premium",
          role: "Super Admin",
        },
        {
          permission: "export-policy-premium",
          role: "Super Admin",
        },

        //DISPOSITION
        {
          permission: "disposition",
          role: "Super Admin",
        },
        {
          permission: "add-disposition",
          role: "Super Admin",
        },
        {
          permission: "edit-disposition",
          role: "Super Admin",
        },
        {
          permission: "delete-disposition",
          role: "Super Admin",
        },
        {
          permission: "update-status-disposition",
          role: "Super Admin",
        },
        {
          permission: "import-disposition",
          role: "Super Admin",
        },
        {
          permission: "export-disposition",
          role: "Super Admin",
        },

        //ASP ACTIVITY CANCEL REASON
        {
          permission: "asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "add-asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "edit-asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "delete-asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "update-status-asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "import-asp-activity-cancel-reason",
          role: "Super Admin",
        },
        {
          permission: "export-asp-activity-cancel-reason",
          role: "Super Admin",
        },

        //LOCATION
        {
          permission: "location",
          role: "Super Admin",
        },
        {
          permission: "list-city",
          role: "Super Admin",
        },
        {
          permission: "add-city",
          role: "Super Admin",
        },
        {
          permission: "edit-city",
          role: "Super Admin",
        },
        {
          permission: "delete-city",
          role: "Super Admin",
        },
        {
          permission: "update-status-city",
          role: "Super Admin",
        },
        {
          permission: "import-city",
          role: "Super Admin",
        },
        {
          permission: "export-city",
          role: "Super Admin",
        },

        {
          permission: "list-region",
          role: "Super Admin",
        },
        {
          permission: "add-region",
          role: "Super Admin",
        },
        {
          permission: "edit-region",
          role: "Super Admin",
        },
        {
          permission: "delete-region",
          role: "Super Admin",
        },
        {
          permission: "update-status-region",
          role: "Super Admin",
        },
        {
          permission: "import-region",
          role: "Super Admin",
        },
        {
          permission: "export-region",
          role: "Super Admin",
        },

        {
          permission: "list-state",
          role: "Super Admin",
        },
        {
          permission: "add-state",
          role: "Super Admin",
        },
        {
          permission: "edit-state",
          role: "Super Admin",
        },
        {
          permission: "delete-state",
          role: "Super Admin",
        },
        {
          permission: "update-status-state",
          role: "Super Admin",
        },
        {
          permission: "import-state",
          role: "Super Admin",
        },
        {
          permission: "export-state",
          role: "Super Admin",
        },

        {
          permission: "list-taluk",
          role: "Super Admin",
        },
        {
          permission: "add-taluk",
          role: "Super Admin",
        },
        {
          permission: "edit-taluk",
          role: "Super Admin",
        },
        {
          permission: "delete-taluk",
          role: "Super Admin",
        },
        {
          permission: "update-status-taluk",
          role: "Super Admin",
        },
        {
          permission: "import-taluk",
          role: "Super Admin",
        },
        {
          permission: "export-taluk",
          role: "Super Admin",
        },

        {
          permission: "list-district",
          role: "Super Admin",
        },
        {
          permission: "add-district",
          role: "Super Admin",
        },
        {
          permission: "edit-district",
          role: "Super Admin",
        },
        {
          permission: "delete-district",
          role: "Super Admin",
        },
        {
          permission: "update-status-district",
          role: "Super Admin",
        },
        {
          permission: "import-district",
          role: "Super Admin",
        },
        {
          permission: "export-district",
          role: "Super Admin",
        },

        {
          permission: "list-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "add-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "edit-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "delete-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "update-status-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "import-nearest-city",
          role: "Super Admin",
        },
        {
          permission: "export-nearest-city",
          role: "Super Admin",
        },

        //RSA CRM WEB PERMISSIONS ASSIGNING
        //ADMIN
        {
          permission: "rsa-crm-web",
          role: "Super Admin",
        },
        {
          permission: "cases-web",
          role: "Super Admin",
        },
        {
          permission: "case-list-web",
          role: "Super Admin",
        },
        {
          permission: "case-list-view-all-web",
          role: "Super Admin",
        },
        {
          permission: "case-view-web",
          role: "Super Admin",
        },
        {
          permission: "sub-service-list-web",
          role: "Super Admin",
        },
        {
          permission: "sub-service-list-view-all-web",
          role: "Super Admin",
        },
        {
          permission: "sub-service-view-web",
          role: "Super Admin",
        },
        {
          permission: "reimbursement-list-web",
          role: "Super Admin",
        },
        {
          permission: "reimbursement-list-view-all-web",
          role: "Super Admin",
        },

        //TL
        {
          permission: "rsa-crm-web",
          role: "Team Leader",
        },
        {
          permission: "cases-web",
          role: "Team Leader",
        },
        {
          permission: "case-list-web",
          role: "Team Leader",
        },
        {
          permission: "case-list-view-all-web",
          role: "Team Leader",
        },
        {
          permission: "case-view-web",
          role: "Team Leader",
        },
        {
          permission: "sub-service-list-web",
          role: "Team Leader",
        },
        {
          permission: "sub-service-list-view-all-web",
          role: "Team Leader",
        },
        {
          permission: "sub-service-view-web",
          role: "Team Leader",
        },
        {
          permission: "reimbursement-list-web",
          role: "Team Leader",
        },
        {
          permission: "reimbursement-list-view-all-web",
          role: "Team Leader",
        },

        //AGENT
        {
          permission: "rsa-crm-web",
          role: "Agent",
        },
        {
          permission: "cases-web",
          role: "Agent",
        },
        {
          permission: "case-list-web",
          role: "Agent",
        },
        {
          permission: "case-list-agent-view-own-web",
          role: "Agent",
        },
        {
          permission: "case-view-web",
          role: "Agent",
        },
        {
          permission: "sub-service-list-web",
          role: "Agent",
        },
        {
          permission: "sub-service-list-agent-view-own-web",
          role: "Agent",
        },
        {
          permission: "sub-service-view-web",
          role: "Agent",
        },
        {
          permission: "reimbursement-list-web",
          role: "Agent",
        },
        {
          permission: "reimbursement-list-agent-view-own-web",
          role: "Agent",
        },
      ];

      for (const permissionRole of permissionRoles) {
        let permissionId = null;
        const permissionExists: any = await Permission.findOne({
          where: {
            name: permissionRole.permission,
          },
          attributes: ["id"],
          paranoid: false,
        });
        if (permissionExists) {
          permissionId = permissionExists.id;
        }

        let roleId = null;
        const roleExists: any = await Role.findOne({
          where: {
            name: permissionRole.role,
          },
          attributes: ["id"],
          paranoid: false,
        });
        if (roleExists) {
          roleId = roleExists.id;
        }

        if (permissionId && roleId) {
          const permissionRoleExists: any = await PermissionRole.findOne({
            where: {
              permissionId: permissionId,
              roleId: roleId,
            },
            attributes: ["id"],
            paranoid: false,
          });

          const details = {
            permissionId: permissionId,
            roleId: roleId,
          };

          if (permissionRoleExists) {
            //Update
            await PermissionRole.update(details, {
              where: {
                id: permissionRoleExists.id,
              },
            });
          } else {
            //Create
            await PermissionRole.create(details);
          }
        } else {
          console.log(permissionRole);
          console.log("Permission / role not found");
        }
      }

      return res.status(200).json({
        success: true,
        message: "Seeders Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  }

  public async userPasswordUpdateSeeder(req: any, res: any) {
    try {
      const payload = req.body;
      const where = {
        ...payload,
      };
      const users: any = await User.findAll({
        attributes: ["id", "roleId", "userName"],
        where: where,
        paranoid: false,
      });

      if (users.length === 0) {
        return res.status(200).json({
          success: false,
          error: "Users not found",
        });
      }

      for (const user of users) {
        const saltHash = utils.genPassword(user.userName);
        await User.update(
          {
            password: saltHash.hash,
            salt: saltHash.salt,
            isNewUser: 0,
            passwordUpdatedAt: new Date(),
            passwordExpiredAt: utils.setPasswordExpiration(
              user.dataValues.roleId
            ),
            updatedAt: new Date(),
          },
          {
            where: {
              id: user.id,
            },
            paranoid: false,
          }
        );
      }

      return res.status(200).json({
        success: true,
        message: "Seeder Run Successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

export default new SeederController();
