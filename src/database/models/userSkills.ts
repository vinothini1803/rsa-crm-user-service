import { DataTypes } from "sequelize";
import { sequelize } from "../database";
import { User } from ".";

const userSkills = sequelize.define("userSkills", {
  id: {
    allowNull: false,
    autoIncrement: true,
    primaryKey: true,
    type: DataTypes.INTEGER.UNSIGNED,
  },
  userId: {
    type: DataTypes.INTEGER.UNSIGNED,
    references: {
      model: "users",
      key: "id",
    },
    onUpdate: "CASCADE",
    onDelete: "SET NULL",
  },
  isPrimaryLanguage: {
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: "0 - Is not primary language, 1 - Is primary language",
  },
  languageSpoken: {
    type: DataTypes.STRING,
  },
  languageId: {
    type: DataTypes.INTEGER.UNSIGNED,
  },
  skillLevel: {
    type: DataTypes.INTEGER,
  },
  createdAt: {
    allowNull: true,
    type: DataTypes.DATE,
  },
  updatedAt: {
    allowNull: true,
    type: DataTypes.DATE,
  },
  deletedAt: {
    allowNull: true,
    type: DataTypes.DATE,
  },
}, {
  indexes: [
    {
      unique: true,
      name: "userId_languageId_unique",
      fields: ["userId", "languageId"],
    },
  ]
});

//Relationships ---------------------------------

userSkills.belongsTo(User, {
  as: "user",
  foreignKey: "userId",
});

export default userSkills;
