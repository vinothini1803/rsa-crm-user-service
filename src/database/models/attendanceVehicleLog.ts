import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const attendanceVehicleLog = sequelize.define(
  "attendanceVehicleLog",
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
    vehicleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    aspId: {
      type: DataTypes.INTEGER.UNSIGNED,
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
    tableName: "attendanceVehicleLogs",
    collate: "utf8mb4_general_ci",
    timestamps: true,
    paranoid: true,
  }
);

export default attendanceVehicleLog;
