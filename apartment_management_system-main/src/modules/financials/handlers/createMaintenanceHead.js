const createMaintenanceHeadService = require('../services/createMaintenanceHead');

function createMaintenanceHeadHandler(fastify) {
  const createMaintenanceHead = createMaintenanceHeadService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const user = request.user;
    const response = await createMaintenanceHead({ body, logTrace, user });
    return reply.code(201).send(response);
  };
}

module.exports = createMaintenanceHeadHandler;
