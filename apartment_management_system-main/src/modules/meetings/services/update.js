const meetingsRepo = require("../repository/meetings");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateMeetingsService(fastify) {
  const { updateById } = meetingsRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update meetings service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Meetings not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateMeetingsService;
