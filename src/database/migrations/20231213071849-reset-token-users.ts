import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `resetToken` VARCHAR(255) NULL DEFAULT NULL AFTER `salt`"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `resetTokenExpiryDate` DATETIME NULL DEFAULT NULL AFTER `resetToken`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP COLUMN `resetToken`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP COLUMN `resetTokenExpiryDate`;"
    );
  },
};
