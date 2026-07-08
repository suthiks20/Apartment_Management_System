const noticesRepo = require("../repository/notices");
const CustomError = require("../../../app/errorHandler/CustomError");

function getNoticesByIdService(fastify) {
  const { findById } = noticesRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get notices by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Notices not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getNoticesByIdService;
