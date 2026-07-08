const createUnitsService = require("../services/create");

function createUnitsHandler(fastify) {
  const createUnits = createUnitsService(fastify);
  return async (request, reply) => {
    const body = {
      ...request.body,
      society_id: Number(request.body.society_id ?? request.user?.society_id ?? 1),
      block_id: Number(request.body.block_id),
      floor_number: request.body.floor_number != null ? Number(request.body.floor_number) : undefined,
      parking_slots: request.body.parking_slots != null ? Number(request.body.parking_slots) : undefined,
    };
    const response = await createUnits({ body, logTrace: request.logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createUnitsHandler;
