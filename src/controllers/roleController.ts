import { Op, Sequelize } from "sequelize";
import { PermissionRole, Role, Permission } from "../database/models/index";
import { Request, Response } from "express";
import { Validator } from "node-input-validator";

class RoleController {
  private static defaultLimit: number = 100;
  private static defaultOffset: number = 0;
  constructor() {}

  getList = async (req: Request, res: Response) => {
    try {
      const { limit, offset, search, status, apiType, report } = req.body;

      // Set default values if parameters are not provided or are invalid
      const where: any = {};

      let roles: any;

      if (apiType == "dropdown") {
        if (search) {
          where[Op.or] = [
            { name: { [Op.like]: `%${search}%` } },
            { displayName: { [Op.like]: `%${search}%` } },
          ];
        }
        if (!report) {
          where.id = {
            [Op.notIn]: [2, 4, 5], //EXCEPT DEALER,ASP, ASP MECHANIC
          };
        } else {
          where.id = {
            [Op.notIn]: [4, 5, 6], //EXCEPT ASP, AND ASP MECHANIC AND Service Regional Manager
          };
        }
        roles = await Role.findAll({
          where,
          attributes: ["id", "name"],
          order: [["id", "asc"]],
        });

        if (roles.length === 0) {
          return res.status(200).json({
            success: false,
            error: "No data found",
          });
        }
      } else {
        if (search) {
          where[Op.or] = [
            Sequelize.literal(
              `IF (deletedAt IS NULL, 'Active', 'Inactive') LIKE "%${search}%"`
            ),
            { name: { [Op.like]: `%${search}%` } },
            { displayName: { [Op.like]: `%${search}%` } },
          ];
        }

        if (status) {
          //ACTIVE
          if (status === "1") {
            where.deletedAt = {
              [Op.is]: null,
            };
          } else {
            //INACTIVE
            where.deletedAt = {
              [Op.not]: null,
            };
          }
        }

        // Limitation value setup
        let limitValue: number = RoleController.defaultLimit;

        if (limit !== undefined) {
          const parsedLimit = parseInt(limit);
          if (!isNaN(parsedLimit) && Number.isInteger(parsedLimit)) {
            limitValue = parsedLimit;
          }
        }

        // Offset value config
        let offsetValue: number = RoleController.defaultOffset;

        if (offset !== undefined) {
          const parsedOffset = parseInt(offset);
          if (!isNaN(parsedOffset) && Number.isInteger(parsedOffset)) {
            offsetValue = parsedOffset;
          }
        }

        roles = await Role.findAndCountAll({
          where,
          attributes: [
            "id",
            "name",
            "displayName",
            [
              Sequelize.literal(
                "( SELECT DATE_FORMAT(createdAt,'%d/%m/%Y %h:%i %p') )"
              ),
              "createdAt",
            ],
            [
              Sequelize.literal(
                "( SELECT IF (deletedAt IS NULL, 'Active', 'Inactive') )"
              ),
              "status",
            ],
            [
              Sequelize.literal("( SELECT IF (deletedAt IS NULL, '1', '0') )"),
              "statusId",
            ],
          ],
          paranoid: false,
          order: [["id", "desc"]],
          limit: limitValue,
          offset: offsetValue,
        });

        if (roles.rows.length === 0) {
          return res.status(200).json({
            success: false,
            error: "No data found",
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Data fetched successfully",
        data: roles,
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
      const { roleId } = req.query;

      let selectedPermissionIds = [];
      let roleData = null;
      if (roleId) {
        const roleExists: any = await Role.findOne({
          where: {
            id: roleId,
          },
          paranoid: false,
        });
        if (!roleExists) {
          return res.status(200).json({
            success: false,
            error: "Role not found",
          });
        }

        roleData = {
          id: roleExists.dataValues.id,
          name: roleExists.dataValues.name,
          displayName: roleExists.dataValues.displayName,
          description: roleExists.dataValues.description,
          aspRoleName: roleExists.dataValues.aspRoleName,
          status: roleExists.dataValues.deletedAt ? 0 : 1,
        };

        const rolePermissions: any = await PermissionRole.findAll({
          where: {
            roleId: roleId,
          },
          attributes: ["permissionId"],
        });
        if (rolePermissions.length > 0) {
          selectedPermissionIds = rolePermissions.map(
            (rolePermission: any) => rolePermission.permissionId
          );
        }
      }

      let webPermissions = await this.getPermissionList(230);
      let mobilePermissions = await this.getPermissionList(231);
      const data = {
        role: roleData,
        web: webPermissions,
        mobile: mobilePermissions,
        selectedPermissionIds: selectedPermissionIds,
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

  getPermissionList = async (typeId: number) => {
    let parentPermissionList = [];
    const parentPermissions: any = await Permission.findAll({
      where: {
        typeId: typeId,
        parentId: {
          [Op.is]: null,
        },
      },
      attributes: ["id", "displayName"],
    });
    if (parentPermissions.length > 0) {
      for (const parentPermission of parentPermissions) {
        //CHILD
        let childPermissionList = [];
        const childPermissions: any = await Permission.findAll({
          where: {
            typeId: typeId,
            parentId: parentPermission.dataValues.id,
          },
          attributes: ["id", "displayName"],
        });
        if (childPermissions.length > 0) {
          for (const childPermission of childPermissions) {
            //SUB CHILD
            let subChildPermissionList = [];
            const subChildPermissions: any = await Permission.findAll({
              where: {
                typeId: typeId,
                parentId: childPermission.dataValues.id,
              },
              attributes: ["id", "displayName"],
            });
            if (subChildPermissions.length > 0) {
              for (const subChildPermission of subChildPermissions) {
                subChildPermissionList.push({
                  id: subChildPermission.dataValues.id,
                  name: subChildPermission.dataValues.displayName,
                });
              }
            }
            childPermissionList.push({
              id: childPermission.dataValues.id,
              name: childPermission.dataValues.displayName,
              subChild: subChildPermissionList,
            });
          }
        }
        parentPermissionList.push({
          id: parentPermission.dataValues.id,
          name: parentPermission.dataValues.displayName,
          child: childPermissionList,
        });
      }
    }
    return parentPermissionList;
  };

  save = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const v = new Validator(payload, {
        name: "required|string",
        displayName: "required|string",
        description: "required|string",
        aspRoleName: "nullable",
        permissionIds: "array",
        "permissionIds.*": "required|numeric",
        status: "required|numeric",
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

      const { permissionIds, ...inputData } = payload;

      //UNIQUE VALIDATION
      if (inputData.roleId) {
        const roleAlreadyExists = await Role.findOne({
          where: {
            name: inputData.name,
            id: {
              [Op.ne]: inputData.roleId,
            },
          },
          attributes: ["id"],
          paranoid: false,
        });
        if (roleAlreadyExists) {
          return res.status(200).json({
            success: false,
            error: "Role name is already taken",
          });
        }
      } else {
        const roleAlreadyExists = await Role.findOne({
          where: {
            name: inputData.name,
          },
          attributes: ["id"],
          paranoid: false,
        });
        if (roleAlreadyExists) {
          return res.status(200).json({
            success: false,
            error: "Role name is already taken",
          });
        }
      }

      let deletedAt = null;
      //Inactive
      if (inputData.status == 0) {
        deletedAt = new Date();
      }

      const data: any = {
        name: inputData.name,
        displayName: inputData.displayName,
        description: inputData.description,
        aspRoleName: inputData.aspRoleName ? inputData.aspRoleName : null,
        deletedAt: deletedAt,
      };

      let roleId: any;
      if (inputData.roleId) {
        await Role.update(data, {
          where: {
            id: inputData.roleId,
          },
          paranoid: false,
        });
        roleId = inputData.roleId;
      } else {
        const role = await Role.create(data);
        roleId = role.dataValues.id;
      }

      await PermissionRole.destroy({
        where: {
          roleId: roleId,
        },
      });

      for (const permissionId of permissionIds) {
        await PermissionRole.create({
          roleId: roleId,
          permissionId: permissionId,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Role saved successfully",
      });
    } catch (error: any) {
      console.log(error);
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  updateStatus = async (req: Request, res: Response) => {
    try {
      const { roleIds, status } = req.body;

      if (roleIds.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Please select atleast one role",
        });
      }

      let deletedAt = null;
      //Inactive
      if (status == 0) {
        deletedAt = new Date();
      }

      for (const roleId of roleIds) {
        const roleExists = await Role.findOne({
          where: {
            id: roleId,
          },
          paranoid: false,
        });
        if (!roleExists) {
          return res.status(200).json({
            success: false,
            error: "Role not found",
          });
        }

        await Role.update(
          {
            deletedAt,
          },
          {
            where: {
              id: roleId,
            },
            paranoid: false,
          }
        );
      }

      return res.status(200).json({
        success: true,
        message: "Role status updated successfully",
      });
    } catch (error: any) {
      console.log(error);
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const { roleIds } = req.body;

      if (roleIds.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Please select atleast one role",
        });
      }

      for (const roleId of roleIds) {
        const roleExists = await Role.findOne({
          where: {
            id: roleId,
          },
          paranoid: false,
        });
        if (!roleExists) {
          return res.status(200).json({
            success: false,
            error: "Role not found",
          });
        }

        await Role.destroy({
          where: {
            id: roleId,
          },
          force: true,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Role deleted successfully",
      });
    } catch (error: any) {
      console.log(error);
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  getDetailByName = async (req: Request, res: Response) => {
    try {
      const { roleName } = req.query;

      const roleExists: any = await Role.findOne({
        where: {
          name: roleName,
        },
        attributes: ["id", "name", "displayName"],
        paranoid: false,
      });
      if (!roleExists) {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: roleExists,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  getDetailById = async (req: Request, res: Response) => {
    try {
      const { roleId } = req.query;

      const roleExists: any = await Role.findOne({
        where: {
          id: roleId,
        },
        attributes: ["id", "name", "displayName"],
        paranoid: false,
      });
      if (!roleExists) {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: roleExists,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  };

  getDetailByIds = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        roleIds: "required|array",
        "roleIds.*": "required|numeric",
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

      const roles: any = await Role.findAll({
        where: {
          id: payload.roleIds,
        },
        attributes: ["id", "name", "displayName"],
      });
      if (roles.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: roles,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  getByIds = async (req: any, res: any) => {
    try {
      const payload = req.body;
      if (payload.roleIds.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Role id is required",
        });
      }

      const roles = await Role.findAll({
        where: {
          id: {
            [Op.in]: payload.roleIds,
          },
        },
        attributes: ["id", "name"],
        paranoid: false,
      });
      if (roles.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: roles,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  //USED IN SLA VIOLATE REASON MASTER
  getAllRoles = async (req: Request, res: Response) => {
    try {
      const { search } = req.body;
      const where: any = {};

      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { displayName: { [Op.like]: `%${search}%` } },
        ];
      }
      const roles: any = await Role.findAll({
        attributes: ["id", "name", "displayName"],
        where,
      });
      if (roles.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Role not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: roles,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };
}

export default new RoleController();
