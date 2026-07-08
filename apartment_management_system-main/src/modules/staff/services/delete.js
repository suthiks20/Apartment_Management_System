const staffRepo = require("../repository/staff");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteStaffService(fastify) {
  const { deleteById } = staffRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete staff service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Staff not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteStaffService;
