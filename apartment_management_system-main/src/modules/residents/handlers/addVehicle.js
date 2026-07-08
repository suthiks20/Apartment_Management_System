const addVehicleService = require('../services/addVehicle');

function addVehicleHandler(fastify) {
  const addVehicle = addVehicleService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await addVehicle({ params, body, user: request.user, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = addVehicleHandler;
