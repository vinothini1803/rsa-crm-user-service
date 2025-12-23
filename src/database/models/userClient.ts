import { DataTypes } from "sequelize";
import { sequelize } from "../database";
import { User } from "../models/index";

const userClient = sequelize.define(
  "userClient",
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
    clientId: {
      type: DataTypes.INTEGER.UNSIGNED,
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
    paranoid: true,
  }
);

User.hasMany(userClient, {
  as: "userClients",
  foreignKey: "userId",
});

export default userClient;
