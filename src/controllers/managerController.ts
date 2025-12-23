import { Request, Response } from "express";
import { Validator } from "node-input-validator";
import { AttendanceLog, Fcmtoken, User } from "../database/models";
import { Op } from "sequelize";
import { sequelize } from "../database/database";
import utils from "../lib/utils";
import axios from "axios";
import config from "../config/config.json";
import RequestValidator from "../lib/requestValidator";

//API with endpoint (Case Service);
const caseServiceUrl = `${config.caseService.host}:${config.caseService.port}/${config.caseService.version}/${config.caseService.serviceAccess.case}`;
const caseServiceEndpoint = config.caseService.endpoint;

class ManagerController {
  constructor() {}

  getAttendanceCount = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        technicianIds: "required|array",
        "technicianIds.*": "required",
        date: "required|date",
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

      const technicianIds = payload.technicianIds;
      const date = payload.date;
      const recentAttendances: any = await AttendanceLog.findAll({
        attributes: [
          [sequelize.fn("MAX", sequelize.col("attendanceLog.id")), "id"],
          "userId",
        ],
        where: {
          shiftId: {
            [Op.not]: 1, // NOT WEEKLY OFF
          },
          // [Op.and]: [
          //   sequelize.where(
          //     sequelize.fn("DATE", sequelize.col("shiftStartDateTime")),
          //     "<=",
          //     date
          //   ),
          //   sequelize.literal(
          //     `(CASE
          //       WHEN actualShiftEndDateTime IS NOT NULL THEN DATE(actualShiftEndDateTime) >= '${date}'
          //       ELSE DATE(shiftEndDateTime) >= '${date}' END)`
          //   ),
          // ],
          [Op.and]: [
            sequelize.where(
              sequelize.fn("DATE", sequelize.col("shiftStartDateTime")),
              date
            ),
          ],
        },
        include: {
          model: User,
          as: "user",
          attributes: ["id", "entityId"],
          where: {
            userTypeId: 143, // ASP MECHANIC
            entityId: {
              [Op.in]: technicianIds,
            },
          },
          required: true,
          paranoid: false,
        },
        group: ["user.entityId"],
        order: [
          [sequelize.fn("MAX", sequelize.col("attendanceLog.id")), "DESC"],
        ],
      });

      const activeAttendanceTechnicians = [
        ...new Set(
          recentAttendances.map(
            (recentAttendance: any) => recentAttendance.user.entityId
          )
        ),
      ];
      const inActiveAttendanceTechnicians = technicianIds.filter(
        (id: number) => !activeAttendanceTechnicians.includes(id)
      );

      return res.status(200).json({
        success: true,
        data: {
          activeAttendanceCount: activeAttendanceTechnicians.length,
          inActiveAttendanceCount: inActiveAttendanceTechnicians.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  getAttendanceDetail = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        technicians: "required",
        date: "required|date",
        search: "string",
        pageType: "required|numeric",
        limit: "required|numeric",
        offset: "required|numeric",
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

      if (payload.technicians.length == 0) {
        return res.status(200).json({
          success: false,
          error: "Technicians not found",
        });
      }

      const technicianIds = payload.technicians.map(
        (technician: any) => technician.id
      );

      const technicianUsers = await User.findAll({
        attributes: ["id", "entityId"],
        where: {
          userTypeId: 143, // ASP MECHANIC
          entityId: {
            [Op.in]: technicianIds,
          },
        },
        paranoid: false,
      });

      for (const technician of payload.technicians) {
        const technicianUserData = technicianUsers.find(
          (technicianUser: any) => technicianUser.entityId === technician.id
        );
        technician.userId = technicianUserData
          ? technicianUserData.dataValues.id
          : null;
      }

      const date = payload.date;
      const attendancesBaseQuery: any = {
        attributes: [
          [sequelize.fn("MAX", sequelize.col("attendanceLog.id")), "id"],
          "userId",
          "vehicleId",
          "shiftStartDateTime",
          "shiftId",
        ],
        where: {
          shiftId: {
            [Op.not]: 1, // NOT WEEKLY OFF
          },
          // [Op.and]: [
          //   sequelize.where(
          //     sequelize.fn("DATE", sequelize.col("shiftStartDateTime")),
          //     "<=",
          //     date
          //   ),
          //   sequelize.literal(
          //     `(CASE
          //       WHEN actualShiftEndDateTime IS NOT NULL THEN DATE(actualShiftEndDateTime) >= '${date}'
          //       ELSE DATE(shiftEndDateTime) >= '${date}' END)`
          //   ),
          // ],
          [Op.and]: [
            sequelize.where(
              sequelize.fn("DATE", sequelize.col("shiftStartDateTime")),
              date
            ),
          ],
        },
        include: {
          model: User,
          as: "user",
          attributes: ["id", "entityId", "code", "name"],
          where: {
            userTypeId: 143, // ASP MECHANIC
            entityId: {
              [Op.in]: technicianIds,
            },
            ...(payload.search &&
              payload.pageType == 1 && {
                //SEARCH TECHNICIAN IN BASE QUERY ONLY FOR ACTIVE PAGE
                [Op.or]: [
                  { code: { [Op.like]: `%${payload.search}%` } },
                  { name: { [Op.like]: `%${payload.search}%` } },
                ],
              }),
          },
          required: true,
          paranoid: false,
        },
        group: ["user.entityId"],
        order: [
          [sequelize.fn("MAX", sequelize.col("attendanceLog.id")), "DESC"],
        ],
      };

      let limitValue: number = 10;
      if (payload.limit) {
        limitValue = payload.limit;
      }

      let offsetValue: number = 0;
      if (payload.offset) {
        offsetValue = payload.offset;
      }

      //ACTIVE COCO TECHNICIAN ATTENDANCES
      let activeAttendancesWithoutLimitOffset = [];
      let activeAttendancesWithLimitOffset = null;
      if (payload.pageType == 1) {
        activeAttendancesWithoutLimitOffset = await AttendanceLog.findAll(
          attendancesBaseQuery
        );

        activeAttendancesWithLimitOffset = await AttendanceLog.findAll({
          ...attendancesBaseQuery,
          limit: limitValue,
          offset: offsetValue,
        });
        if (activeAttendancesWithLimitOffset.length == 0) {
          return res.status(200).json({
            success: false,
            error: "No data found",
          });
        }
      }

      //IN ACTIVE COCO TECHNICIAN ATTENDANCES
      let filteredInActiveAttendances = [];
      let inActiveAttendancesWithLimitOffset = null;
      if (payload.pageType == 2) {
        const activeAttendancesDetails = await AttendanceLog.findAll(
          attendancesBaseQuery
        );

        const activeAttendanceTechnicians = [
          ...new Set(
            activeAttendancesDetails.map(
              (activeAttendancesDetail: any) =>
                activeAttendancesDetail.user.entityId
            )
          ),
        ];

        const inActiveAttendancesWithoutLimitOffset =
          payload.technicians.filter(
            (payloadTechnician: any) =>
              !activeAttendanceTechnicians.includes(payloadTechnician.id)
          );

        filteredInActiveAttendances = inActiveAttendancesWithoutLimitOffset;

        //FILTER BASED ON SEARCH
        if (payload.search) {
          const searchKeyword = payload.search.toLowerCase();
          filteredInActiveAttendances =
            inActiveAttendancesWithoutLimitOffset.filter(
              (inActiveAttendanceWithoutLimitOffsetTechnician: any) => {
                return (
                  inActiveAttendanceWithoutLimitOffsetTechnician.code
                    .toLowerCase()
                    .includes(searchKeyword) ||
                  inActiveAttendanceWithoutLimitOffsetTechnician.name
                    .toLowerCase()
                    .includes(searchKeyword)
                );
              }
            );
        }

        //FILTER BASED ON LIMIT & OFFSET
        inActiveAttendancesWithLimitOffset = filteredInActiveAttendances.slice(
          offsetValue,
          offsetValue + limitValue
        );
        if (inActiveAttendancesWithLimitOffset.length == 0) {
          return res.status(200).json({
            success: false,
            error: "No data found",
          });
        }
      }

      return res.status(200).json({
        success: true,
        data: {
          activeAttendances: activeAttendancesWithLimitOffset,
          activeAttendanceCount: activeAttendancesWithoutLimitOffset.length,
          inactiveAttendances: inActiveAttendancesWithLimitOffset,
          inactiveAttendanceCount: filteredInActiveAttendances.length,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  getAspMechanicAttendanceDetail = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        attendanceLogId: "required|numeric",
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

      const attendanceLog = await AttendanceLog.findOne({
        attributes: ["id", "vehicleId", "shiftStartDateTime"],
        where: {
          id: payload.attendanceLogId,
        },
      });
      if (!attendanceLog) {
        return res.status(200).json({
          success: false,
          error: `Attendance log not found`,
        });
      }

      return res.status(200).json({
        success: true,
        data: attendanceLog,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };

  cocoAssetActiveReminderToManagers = async (req: Request, res: Response) => {
    try {
      const payload = req.body;
      const validatorRules = {
        activeReminderOwnPatrolVehicles: "required|array",
        "activeReminderOwnPatrolVehicles.*": "required",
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

      for (const activeReminderOwnPatrolVehicle of payload.activeReminderOwnPatrolVehicles) {
        //GET ZM & NM BASED ON RM
        const zmAndNmOfRegionalManagerResponse: any =
          await utils.getZmAndNmOfRegionalManager(
            activeReminderOwnPatrolVehicle.rmId
          );
        const userIds = [activeReminderOwnPatrolVehicle.rmId];

        if (zmAndNmOfRegionalManagerResponse.success) {
          if (zmAndNmOfRegionalManagerResponse.data.zonalManager) {
            userIds.push(zmAndNmOfRegionalManagerResponse.data.zonalManager.id);
          }

          if (zmAndNmOfRegionalManagerResponse.data.nationalManager) {
            userIds.push(
              zmAndNmOfRegionalManagerResponse.data.nationalManager.id
            );
          }
        }

        const notificationDetails = [];
        const uniqueUserIds = [...new Set(userIds)];
        for (const uniqueUserId of uniqueUserIds) {
          //GET FCM TOKENS
          const userFcmTokens: any = await Fcmtoken.findAll({
            where: {
              userId: uniqueUserId,
            },
            attributes: ["id", "userId", "fcmToken"],
            order: [["id", "DESC"]],
            limit: 3,
          });

          for (const userFcmToken of userFcmTokens) {
            notificationDetails.push({
              title: "COCO Asset Activation Reminder",
              body: `Activate your asset - ${activeReminderOwnPatrolVehicle.vehicleNumber} (${activeReminderOwnPatrolVehicle.vehicleType}) on ${activeReminderOwnPatrolVehicle.activateDate}`,
              to: userFcmToken.fcmToken,
              userId: userFcmToken.userId,
            });
          }
        }

        //SEND NOTIFICATION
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
        message: "Notification processed successfully",
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message,
      });
    }
  };
}

export default new ManagerController();
