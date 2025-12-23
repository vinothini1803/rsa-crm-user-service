import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addConstraint("userSkills", {
      fields: ["userId", "languageId"],
      type: "unique",
      name: "userId_languageId_unique",
    });
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeConstraint("userSkills", "userId_languageId_unique");
  },
};