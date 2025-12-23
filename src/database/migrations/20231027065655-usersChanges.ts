import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `isLoginCredentialMailSent` BOOLEAN DEFAULT 0 AFTER `isNewUser`"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP COLUMN `isLoginCredentialMailSent`;"
    );
  },
};
