import { DataTypes } from "sequelize";
import { sequelize } from "../database";

const User = sequelize.define(
  "user",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    roleId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    userTypeId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    entityId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userName: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    mobileNumber: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    salt: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    resetToken: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    resetTokenExpiryDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isNewUser: {
      type: DataTypes.BOOLEAN,
      defaultValue: 1,
    },
    isLoginCredentialMailSent: {
      type: DataTypes.BOOLEAN,
      defaultValue: 0,
    },
    passwordUpdatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    passwordExpiredAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    termsAndConditionAcceptedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    termsAndConditionAcceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    profileName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    groupId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    memberOfId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    reportToId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    serviceOrganisationId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    callCenterId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    callCenterLevelId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // cityId: {
    //   type: DataTypes.INTEGER.UNSIGNED,
    //   allowNull: true,
    // },
    otp: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    inShift: {
      type: DataTypes.BOOLEAN,
      defaultValue: 0,
    },
    lastLoginDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastLogoutDateTime: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    tokenVersion: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    tokenExpiryAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isLoggedIn: {
      type: DataTypes.BOOLEAN,
      defaultValue: 0,
    },
    mapViewFilters: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    levelId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    replacementUserId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    serviceZmId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    smeUserId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    tlId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    serviceNmId: {
      type: DataTypes.INTEGER.UNSIGNED,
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

User.belongsTo(User, {
  as: "serviceZm",
  foreignKey: "serviceZmId",
});

User.belongsTo(User, {
  as: "serviceNm",
  foreignKey: "serviceNmId",
});

User.belongsTo(User, {
  as: "replacementUser",
  foreignKey: "replacementUserId",
});

export default User;
