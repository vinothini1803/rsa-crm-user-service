import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `levelId` INT UNSIGNED NULL DEFAULT NULL AFTER `lastLogoutDateTime`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query("ALTER TABLE `users` DROP `levelId`");
  },
};
