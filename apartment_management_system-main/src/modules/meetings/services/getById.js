const meetingsRepo = require("../repository/meetings");
const CustomError = require("../../../app/errorHandler/CustomError");

function getMeetingsByIdService(fastify) {
  const { findById } = meetingsRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get meetings by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Meetings not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getMeetingsByIdService;
