import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.removeConstraint(
      "attendanceVehicleLogs",
      "attendancevehiclelogs_ibfk_1"
    );

    await queryInterface.removeConstraint(
      "attendanceVehicleLogs",
      "attendanceVehicleLogs_unique"
    );

    await queryInterface.addConstraint("attendanceVehicleLogs", {
      fields: ["attendanceLogId"],
      type: "foreign key",
      name: "attendancevehiclelogs_ibfk_1",
      references: {
        table: "attendanceLogs",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.addConstraint("attendanceVehicleLogs", {
      fields: ["attendanceLogId", "vehicleId"],
      type: "unique",
      name: "attendanceVehicleLogs_unique",
    });
  },
};
