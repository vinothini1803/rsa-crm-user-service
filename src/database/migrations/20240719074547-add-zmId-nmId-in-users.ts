import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `serviceZmId` INT UNSIGNED NULL DEFAULT NULL AFTER `lastLogoutDateTime`;"
    );

    await queryInterface.addConstraint("users", {
      fields: ["serviceZmId"],
      type: "foreign key",
      name: "users_serviceZmId_fk",
      references: {
        table: "users",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `serviceNmId` INT UNSIGNED NULL DEFAULT NULL AFTER `serviceZmId`;"
    );

    await queryInterface.addConstraint("users", {
      fields: ["serviceNmId"],
      type: "foreign key",
      name: "users_serviceNmId_fk",
      references: {
        table: "users",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeConstraint("users", "users_serviceZmId_fk");
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP `serviceZmId`"
    );

    await queryInterface.removeConstraint("users", "users_serviceNmId_fk");
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP `serviceNmId`"
    );
  },
};
