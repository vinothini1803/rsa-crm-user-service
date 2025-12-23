import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // await queryInterface.sequelize.query(
    //   "ALTER TABLE `users` ADD `cityId` INT UNSIGNED NULL DEFAULT NULL AFTER `address`;"
    // );
  },
  down: async (queryInterface: QueryInterface) => {
    // await queryInterface.sequelize.query(
    //   "ALTER TABLE `users` DROP COLUMN `cityId`;"
    // );
  },
};
