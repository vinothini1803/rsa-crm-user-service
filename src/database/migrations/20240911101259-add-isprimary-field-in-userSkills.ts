import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userSkills` ADD `isPrimaryLanguage` TINYINT DEFAULT 0 COMMENT '0 - Is not primary language, 1 - Is primary language' AFTER `userId`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `isPrimaryLanguage`"
    );
  },
};
