import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const attachment = sequelize.define(
  "attachment",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    attachmentTypeId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    attachmentOfId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    entityId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    fileName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    originalName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "attachments",
    collate: "utf8mb4_general_ci",
    timestamps: true,
    paranoid: true,
  }
);

export default attachment;
