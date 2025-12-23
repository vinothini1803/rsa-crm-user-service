import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` ADD `appVersion` VARCHAR(60) DEFAULT NULL AFTER `longitude`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` ADD `deviceName` VARCHAR(60) DEFAULT NULL AFTER `appVersion`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` ADD `deviceOs` VARCHAR(60) DEFAULT NULL AFTER `deviceName`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` ADD `deviceOsVersion` VARCHAR(60) DEFAULT NULL AFTER `deviceOs`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` DROP `deviceOsVersion`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` DROP `deviceOs`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` DROP `deviceName`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogs` DROP `appVersion`;"
    );
  },
};

