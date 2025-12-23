import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `totalCasesCount`"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `cancelledCaseCount` INT NULL DEFAULT NULL AFTER `pendingCaseCount`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `totalCasesCount` INT NULL DEFAULT NULL AFTER `successCasesCount`"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `cancelledCaseCount`"
    );
  },
};