import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `smeUserId` INT UNSIGNED NULL DEFAULT NULL AFTER `serviceNmId`;"
    );

    await queryInterface.addConstraint("users", {
      fields: ["smeUserId"],
      type: "foreign key",
      name: "users_smeUserId_fk",
      references: {
        table: "users",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.sequelize.query(
      "ALTER TABLE `users` ADD `tlId` INT UNSIGNED NULL DEFAULT NULL AFTER `smeUserId`;"
    );

    await queryInterface.addConstraint("users", {
      fields: ["tlId"],
      type: "foreign key",
      name: "users_tlId_fk",
      references: {
        table: "users",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeConstraint("users", "users_smeUserId_fk");
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP `serviceNmId`"
    );
    await queryInterface.removeConstraint("users", "users_tlId_fk");
    await queryInterface.sequelize.query(
      "ALTER TABLE `users` DROP `tlId`"
    );
  },
};
