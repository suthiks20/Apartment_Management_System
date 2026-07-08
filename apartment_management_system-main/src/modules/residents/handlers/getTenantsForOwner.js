const getTenantsForOwnerService = require('../services/getTenantsForOwner');

function getTenantsForOwnerHandler(fastify) {
  const getTenantsForOwner = getTenantsForOwnerService(fastify);
  return async (request, reply) => {
    const response = await getTenantsForOwner({
      ownerId:  request.params.id,
      user:     request.user,
      logTrace: request.logTrace,
    });
    return reply.code(200).send(response);
  };
}

module.exports = getTenantsForOwnerHandler;
