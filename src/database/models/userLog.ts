import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const userLog = sequelize.define(
  "userLog",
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
    ipAddress: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    latitude: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    appVersion: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    deviceName: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    deviceOs: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    deviceOsVersion: {
      type: DataTypes.STRING(60),
      allowNull: true,
    },
    deviceTime: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    deviceFcmToken: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    callCenterId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    loginDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    logoutDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    collate: "utf8mb4_general_ci",
    timestamps: true,
  }
);

export default userLog;
