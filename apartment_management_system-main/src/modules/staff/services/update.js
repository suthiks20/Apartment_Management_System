const staffRepo = require("../repository/staff");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateStaffService(fastify) {
  const { updateById } = staffRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update staff service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Staff not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateStaffService;
