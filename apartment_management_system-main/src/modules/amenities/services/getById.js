const amenitiesRepo = require("../repository/amenities");
const CustomError = require("../../../app/errorHandler/CustomError");

function getAmenitiesByIdService(fastify) {
  const { findById } = amenitiesRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get amenities by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Amenities not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getAmenitiesByIdService;
