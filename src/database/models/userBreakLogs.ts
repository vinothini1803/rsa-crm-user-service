import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const userBreakLogs = sequelize.define(
  "userBreakLogs",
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
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    userStatus: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "Referring configs table",
    },
    startDateTime: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    endDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    duration: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Duration in seconds",
    },
  },
  {
    collate: "utf8mb4_general_ci",
    timestamps: true,
    tableName: "userBreakLogs",
  }
);

export default userBreakLogs;
