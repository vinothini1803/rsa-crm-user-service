import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `isNewUser` TINYINT NOT NULL DEFAULT '1' AFTER `salt`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `passwordUpdatedAt` DATETIME NULL DEFAULT NULL AFTER `isNewUser`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `passwordExpiredAt` DATETIME NULL DEFAULT NULL AFTER `passwordUpdatedAt`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD termsAndConditionAcceptedBy INT UNSIGNED NULL DEFAULT NULL AFTER passwordExpiredAt"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `termsAndConditionAcceptedAt` DATETIME NULL DEFAULT NULL AFTER `termsAndConditionAcceptedBy`;"
    );
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE users DROP COLUMN isNewUser;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE users DROP COLUMN passwordUpdatedAt;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE users DROP COLUMN passwordExpiredAt;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE users DROP COLUMN termsAndConditionAcceptedBy;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE users DROP COLUMN termsAndConditionAcceptedAt;"
    );
  },
};
