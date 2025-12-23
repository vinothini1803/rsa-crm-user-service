import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("attendanceLogs", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false,
      },
      shiftId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
      },
      shiftStartDateTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      vehicleId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        comment: "Own Patrol Vehicle ID",
      },
      balanceShiftDuration: {
        type: DataTypes.STRING(20),
        allowNull: true,
        comment: "In Seconds",
      },
      totalShiftDuration: {
        type: DataTypes.STRING(20),
        allowNull: true,
        comment: "In Seconds",
      },
      shiftEndDateTime: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: "Original Shift End Date Time",
      },
      actualShiftEndDateTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      actualShiftEndReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("attendanceLogs");
  },
};
