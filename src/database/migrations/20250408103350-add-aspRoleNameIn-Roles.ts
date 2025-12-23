import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `roles` ADD `aspRoleName` VARCHAR(191) NULL DEFAULT NULL AFTER `description`"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `roles` DROP COLUMN `aspRoleName`;"
    );
  },
};
