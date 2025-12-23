import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` ADD `isShiftEndReminderSent` BOOLEAN DEFAULT 0 AFTER `shiftEndDateTime`"
    );
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `attendanceLogs` DROP COLUMN `isShiftEndReminderSent`;"
    );
  },
};
