import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceVehicleLogs` ADD `reason` TEXT NULL AFTER `vehicleId`"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceVehicleLogs` DROP COLUMN `reason`;"
    );
  },
};
