import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `tokenVersion` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `lastLogoutDateTime`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP COLUMN `tokenVersion`;"
    );
  },
};
