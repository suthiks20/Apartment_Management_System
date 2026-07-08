const meetingsRepo = require("../repository/meetings");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteMeetingsService(fastify) {
  const { deleteById } = meetingsRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete meetings service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Meetings not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteMeetingsService;
