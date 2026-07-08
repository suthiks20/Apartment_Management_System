const noticesRepo = require("../repository/notices");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteNoticesService(fastify) {
  const { deleteById } = noticesRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete notices service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Notices not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteNoticesService;
