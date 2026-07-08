const updateMaintenanceHeadService = require('../services/updateMaintenanceHead');

function updateMaintenanceHeadHandler(fastify) {
  const updateMaintenanceHead = updateMaintenanceHeadService(fastify);
  return async (request, reply) => {
    const { body, params, logTrace } = request;
    const user = request.user;
    const response = await updateMaintenanceHead({ body, params, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = updateMaintenanceHeadHandler;
