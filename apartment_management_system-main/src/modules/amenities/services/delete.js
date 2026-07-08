const amenitiesRepo = require("../repository/amenities");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteAmenitiesService(fastify) {
  const { deleteById } = amenitiesRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete amenities service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Amenities not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteAmenitiesService;
