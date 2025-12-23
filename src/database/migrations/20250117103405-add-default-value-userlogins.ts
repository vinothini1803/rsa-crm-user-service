import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `assignedCasesCount` `assignedCasesCount` INT NULL DEFAULT '0';"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `successCasesCount` `successCasesCount` INT NULL DEFAULT '0';"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `pendingCaseCount` `pendingCaseCount` INT NULL DEFAULT '0';"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `cancelledCaseCount` `cancelledCaseCount` INT NULL DEFAULT '0';"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `assignedCasesCount` `assignedCasesCount` INT NULL DEFAULT NULL;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `successCasesCount` `successCasesCount` INT NULL DEFAULT NULL;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `pendingCaseCount` `pendingCaseCount` INT NULL DEFAULT NULL;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` CHANGE `cancelledCaseCount` `cancelledCaseCount` INT NULL DEFAULT NULL;"
    );
  },
};