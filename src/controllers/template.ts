import { Request, Response } from "express";
import { QueryTypes } from "sequelize";
import { sequelize } from "../database/database";
import { Role, User } from "../database/models";

class TemplateController {
  constructor() {}

  getMasterDetails = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const userQueryResults = await Promise.all(
        payload.userQueries.map(async (userQuery: any) => {
          const sqlResult: any = await sequelize.query(userQuery.query, {
            type: QueryTypes.SELECT,
          });

          // Extract the values dynamically
          // const valuesArray = sqlResult.map((item: any) => {
          //   const columnName = Object.keys(item)[0];
          //   return item[columnName];
          // });

          // userQuery.queryResult = valuesArray;
          userQuery.queryResult = Object.values(sqlResult);
          if (sqlResult.length == 0) {
            return userQuery;
          }

          for (const userQueryResultData of userQuery.queryResult) {
            // userQueryResultData.roleName = null;
            if (userQuery.userRoleId) {
              const roleExists = await Role.findOne({
                attributes: ["id", "name"],
                where: { id: userQuery.userRoleId },
              });

              userQueryResultData.roleName =
                roleExists?.dataValues.name || null;
            }
          }

          // userQuery.queryResult[0].roleName = null;
          // if (userQuery.userRoleId) {
          //   const roleExists = await Role.findOne({
          //     where: { id: userQuery.userRoleId },
          //   });

          //   userQuery.queryResult[0].roleName =
          //     roleExists?.dataValues.name || null;
          // }
          return userQuery;
        })
      );

      return res.status(200).json({
        success: true,
        data: userQueryResults,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };
}

export default new TemplateController();
