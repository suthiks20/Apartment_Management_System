const assetsRepo = require("../repository/assets");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateAssetsService(fastify) {
  const { updateById } = assetsRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update assets service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Assets not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateAssetsService;
