import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `permissions` ADD `displayOrder` INT UNSIGNED NULL DEFAULT NULL AFTER `description`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `permissions` DROP `displayOrder`"
    );
  },
};
