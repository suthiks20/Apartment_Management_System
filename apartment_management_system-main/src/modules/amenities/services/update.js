const amenitiesRepo = require("../repository/amenities");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateAmenitiesService(fastify) {
  const { updateById } = amenitiesRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update amenities service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Amenities not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateAmenitiesService;
