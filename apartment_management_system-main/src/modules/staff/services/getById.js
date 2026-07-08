const staffRepo = require("../repository/staff");
const CustomError = require("../../../app/errorHandler/CustomError");

function getStaffByIdService(fastify) {
  const { findById } = staffRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get staff by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Staff not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getStaffByIdService;
