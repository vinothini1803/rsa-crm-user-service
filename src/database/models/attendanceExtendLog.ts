import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const attendanceExtendLog = sequelize.define(
  "attendanceExtendLog",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    attendanceLogId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    duration: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "attendanceExtendLogs",
    collate: "utf8mb4_general_ci",
    timestamps: true,
    paranoid: true,
  }
);

export default attendanceExtendLog;
