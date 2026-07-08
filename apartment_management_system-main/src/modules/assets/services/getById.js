const assetsRepo = require("../repository/assets");
const CustomError = require("../../../app/errorHandler/CustomError");

function getAssetsByIdService(fastify) {
  const { findById } = assetsRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get assets by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Assets not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getAssetsByIdService;
