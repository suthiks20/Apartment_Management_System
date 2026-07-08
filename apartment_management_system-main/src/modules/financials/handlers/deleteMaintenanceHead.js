const deleteMaintenanceHeadService = require('../services/deleteMaintenanceHead');

function deleteMaintenanceHeadHandler(fastify) {
  const deleteMaintenanceHead = deleteMaintenanceHeadService(fastify);
  return async (request, reply) => {
    const { params, logTrace } = request;
    const user = request.user;
    const response = await deleteMaintenanceHead({ params, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = deleteMaintenanceHeadHandler;
