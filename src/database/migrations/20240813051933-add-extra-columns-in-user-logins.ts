import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `lastAllocatedCaseTime` DATETIME DEFAULT NULL AFTER `userLongitute`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `pendingCaseCount` INT DEFAULT NULL AFTER `lastAllocatedCaseTime`;"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `earlyLogoutTime` DATETIME DEFAULT NULL AFTER `pendingCaseCount`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `earlyLogoutTime`"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `pendingCaseCount`"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `lastAllocatedCaseTime`"
    );
  },
};
