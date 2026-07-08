const getAllMaintenanceHeadsService = require('../services/getAllMaintenanceHeads');

function getAllMaintenanceHeadsHandler(fastify) {
  const getAllMaintenanceHeads = getAllMaintenanceHeadsService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const user = request.user;
    const response = await getAllMaintenanceHeads({ query, logTrace, user });
    return reply.code(200).send(response);
  };
}

module.exports = getAllMaintenanceHeadsHandler;
