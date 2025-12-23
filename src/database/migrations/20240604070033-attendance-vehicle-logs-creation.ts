import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("attendanceVehicleLogs", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      attendanceLogId: {
        type: DataTypes.INTEGER.UNSIGNED,
        references: {
          model: "attendanceLogs",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false,
      },
      vehicleId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        comment: "Own Patrol Vehicle ID",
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

    await queryInterface.addConstraint("attendanceVehicleLogs", {
      fields: ["attendanceLogId", "vehicleId"],
      type: "unique",
      name: "attendanceVehicleLogs_unique",
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("attendanceVehicleLogs");
  },
};
