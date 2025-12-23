import { Request, Response } from "express";
import { Op } from "sequelize";
import { Role, User } from "../database/models/index";

class CommonController {
  constructor() { }

  getMasterDetails = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const { regionalManagerId, fetchAllRoles, agentId, rmId, userIds, searchUsers } = payload;

      let regionalManagerData = null;
      let allRolesData = null;
      let agentData = null;
      let rmData = null;
      let usersData = null;
      let searchedUsersData = null;

      const [regionalManagerExists, allRolesExists, agentExists, rmExists, usersExists, searchedUsersExists]: any = await Promise.all([
        regionalManagerId &&
        User.findOne({
          attributes: ["id", "name", "mobileNumber", "serviceZmId"],
          where: {
            id: regionalManagerId,
          },
          paranoid: false,
          include: [
            {
              model: User,
              as: "serviceZm",
              attributes: ["id", "name", "mobileNumber", "serviceNmId"],
              required: false,
              paranoid: false,
              include: [
                {
                  model: User,
                  as: "serviceNm",
                  attributes: ["id", "name", "mobileNumber"],
                  required: false,
                  paranoid: false,
                },
              ],
            },
          ],
        }),

        fetchAllRoles &&
        Role.findAll({
          attributes: ["id", "name", "aspRoleName"],
          paranoid: false,
        }),

        agentId &&
        User.findOne({
          attributes: ["id", "name"],
          where: {
            id: agentId,
          },
          paranoid: false,
        }),

        rmId &&
        User.findOne({
          attributes: ["id", "name","email"],
          where: {
            id: rmId,
          },
          paranoid: false,
          include: [
            {
              model: User,
              as: "serviceZm",
              attributes: ["id", "name", "email"],
              required: false,
              paranoid: false,
            },
          ],
        }),

        userIds &&
        userIds.length > 0 &&
        User.findAll({
          attributes: ["id", "name"],
          where: {
            id: {
              [Op.in]: userIds,
            },
          },
          paranoid: false,
        }),

        searchUsers &&
        User.findAll({
          attributes: ["id", "name"],
          where: {
            name: {
              [Op.like]: `%${searchUsers}%`,
            },
          },
          paranoid: false,
        }),
      ]);

      if (regionalManagerId && !regionalManagerExists) {
        return res.status(200).json({
          success: false,
          error: "Regional manager not found",
        });
      }

      regionalManagerData = regionalManagerExists;
      allRolesData = allRolesExists;
      agentData = agentExists;
      rmData = rmExists;
      usersData = usersExists;
      searchedUsersData = searchedUsersExists;

      const data = {
        regionalManager: regionalManagerData,
        allRoles: allRolesData,
        agent: agentData,
        rm: rmData,
        usersInformation: usersData,
        searchedUsers: searchedUsersData,
      };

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
  };
}

export default new CommonController();
