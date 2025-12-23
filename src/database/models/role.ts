import { DataTypes } from "sequelize";
import { sequelize } from "../database";
import { User } from "./index";
import moment from "moment";

const role = sequelize.define(
  "role",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    displayName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    aspRoleName: {
      type: DataTypes.STRING(191),
      allowNull: true,
    },
    createdById: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    updatedById: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    deletedById: {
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

//Relationships ---------------------------------

role.hasMany(User, {
  foreignKey: "roleId",
  onUpdate: "CASCADE",
  onDelete: "SET NULL",
});

User.belongsTo(role, {
  foreignKey: "roleId",
  onUpdate: "CASCADE",
  onDelete: "SET NULL",
});

export default role;
