import { QueryInterface } from "sequelize";

module.exports = {
    up: async (queryInterface: QueryInterface) => {
        await queryInterface.sequelize.query(
            "ALTER TABLE `userLogs` ADD `deviceTime` VARCHAR(255) DEFAULT NULL AFTER `deviceOsVersion`;"
        );
        await queryInterface.sequelize.query(
            "ALTER TABLE `userLogs` ADD `deviceFcmToken` VARCHAR(255) DEFAULT NULL AFTER `deviceTime`;"
        );
    },

    down: async (queryInterface: QueryInterface) => {
        await queryInterface.sequelize.query(
            "ALTER TABLE `userLogs` DROP `deviceFcmToken`;"
        );
        await queryInterface.sequelize.query(
            "ALTER TABLE `userLogs` DROP `deviceTime`;"
        );
    },
};

