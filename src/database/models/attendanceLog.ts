import { DataTypes } from "sequelize";
import { sequelize } from "../database";
import attendanceExtendLog from "./attendanceExtendLog";
import User from "./User";

const attendanceLog = sequelize.define(
  "attendanceLog",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    shiftId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    shiftStartDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    vehicleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    aspId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    isShiftInHold: {
      type: DataTypes.BOOLEAN,
      defaultValue: 0,
    },
    shiftInHoldError: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    balanceShiftDuration: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    totalShiftDuration: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    shiftEndDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isShiftEndReminderSent: {
      type: DataTypes.BOOLEAN,
      defaultValue: 0,
    },
    actualShiftEndDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    actualShiftEndReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "attendanceLogs",
    collate: "utf8mb4_general_ci",
    timestamps: true,
    paranoid: true,
  }
);

attendanceLog.hasMany(attendanceExtendLog, {
  foreignKey: "attendanceLogId",
  as: "attendanceExtendLogs",
});

attendanceLog.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

export default attendanceLog;
