import { DataTypes } from "sequelize";
import { sequelize } from "../database";
import { Role } from "./index";

const permissionRole = sequelize.define(
  "permissionRole",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    permissionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    roleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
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

//Relationships ---------------------------------

Role.hasMany(permissionRole, {
  foreignKey: "roleId",
  as: "permissions",
});

export default permissionRole;
