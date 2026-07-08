const assetsRepo = require("../repository/assets");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteAssetsService(fastify) {
  const { deleteById } = assetsRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete assets service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Assets not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteAssetsService;
