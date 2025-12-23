import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable('userLogins', {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: DataTypes.INTEGER.UNSIGNED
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
        shiftType: {
          type: DataTypes.INTEGER
        },
        userStatus: {
          type: DataTypes.INTEGER
        },
        loggedInAt: {
          type: DataTypes.DATE
        },
        loggedOutAt: {
          type: DataTypes.DATE
        },
        breakTimeStartsAt: {
          type: DataTypes.TIME
        },
        breakTimeEndsAt: {
          type: DataTypes.TIME
        },
        noOfBreaks: {
          type: DataTypes.INTEGER
        },
        assignedCasesCount: {
          type: DataTypes.INTEGER
        },
        successCasesCount: {
          type: DataTypes.INTEGER
        },
        totalCasesCount: {
          type: DataTypes.INTEGER
        },
        ipLoggedIn: {
          type: DataTypes.STRING
        },
        userLatitude: {
          type: DataTypes.STRING
        },
        userLongitute: {
          type: DataTypes.STRING
        },
        createdAt: {
          allowNull: true,
          type: DataTypes.DATE
        },
        updatedAt: {
          allowNull: true, 
          type: DataTypes.DATE
        },
        deletedAt: {
            allowNull: true,
            type: DataTypes.DATE
        }
      });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("userLogins");
  },
};
