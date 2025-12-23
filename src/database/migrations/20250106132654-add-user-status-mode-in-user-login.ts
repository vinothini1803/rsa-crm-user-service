import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` ADD `userStatusMode` TINYINT NULL DEFAULT '0' COMMENT '0-Manual,1-Auto' AFTER `userStatus`;"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `userLogins` DROP `userStatusMode`"
    );
  },
};
