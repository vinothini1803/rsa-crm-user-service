import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `prevCaseAllocatedTime` DATETIME NULL DEFAULT NULL AFTER `lastAllocatedCaseTime`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP COLUMN `prevCaseAllocatedTime`;"
    );
  },
};
