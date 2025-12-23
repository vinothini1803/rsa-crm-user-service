import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const userLogins = sequelize.define(
  "userLogins",
  {
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER.UNSIGNED,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: "users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    shiftType: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    userStatus: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    userStatusMode: {
      type: DataTypes.TINYINT,
      defaultValue: 0,
      comment: "0 - Manual, 1 - Auto",
    },
    loggedInAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    loggedOutAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    breakTimeStartsAt: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    breakTimeEndsAt: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    noOfBreaks: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    assignedCasesCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    successCasesCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    ipLoggedIn: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userLatitude: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userLongitute: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    lastAllocatedCaseTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    prevCaseAllocatedTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    pendingCaseCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    cancelledCaseCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    earlyLogoutTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "userLogins",
    timestamps: true,
  }
);

export default userLogins;
