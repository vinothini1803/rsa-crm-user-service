import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `mapViewFilters` JSON NULL DEFAULT NULL AFTER `isLoggedIn`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP COLUMN `mapViewFilters`;"
    );
  },
};

