import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `replacementUserId` INT UNSIGNED NULL DEFAULT NULL AFTER `lastLogoutDateTime`;"
    );

    await queryInterface.addConstraint("users", {
      fields: ["replacementUserId"],
      type: "foreign key",
      name: "users_replacementUserId_fk",
      references: {
        table: "users",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeConstraint(
      "users",
      "users_replacementUserId_fk"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP `replacementUserId`"
    );
  },
};
