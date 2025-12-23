import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userSkills` ADD `languageId` INT UNSIGNED NULL DEFAULT NULL AFTER `languageSpoken`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userSkills` DROP `languageId`"
    );
  },
};