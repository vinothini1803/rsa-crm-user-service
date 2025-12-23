import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` ADD `aspId` INT UNSIGNED NULL DEFAULT NULL AFTER `vehicleId`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` ADD `isShiftInHold` BOOLEAN DEFAULT 0 AFTER `aspId`"
    );

    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` ADD `shiftInHoldError` TEXT NULL  AFTER `isShiftInHold`"
    );

    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceVehicleLogs` ADD `aspId` INT UNSIGNED NULL DEFAULT NULL AFTER `vehicleId`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` DROP COLUMN `aspId`;"
    );

    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` DROP COLUMN `isShiftInHold`;"
    );

    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` DROP COLUMN `shiftInHoldError`;"
    );

    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceVehicleLogs` DROP COLUMN `aspId`;"
    );
  },
};
