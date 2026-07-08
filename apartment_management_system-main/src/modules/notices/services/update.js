const noticesRepo = require("../repository/notices");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateNoticesService(fastify) {
  const { updateById } = noticesRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update notices service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Notices not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateNoticesService;
