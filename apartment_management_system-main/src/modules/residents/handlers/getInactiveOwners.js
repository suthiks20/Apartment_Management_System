const getInactiveOwnersService = require('../services/getInactiveOwners');

function getInactiveOwnersHandler(fastify) {
  const getInactiveOwners = getInactiveOwnersService(fastify);
  return async (request, reply) => {
    try {
      const response = await getInactiveOwners({
        query:    request.query,
        user:     request.user,
        logTrace: request.logTrace,
      });
      return reply.code(200).send(response);
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in getInactiveOwners handler');
      return reply.code(500).send({ success: false, error: error.message });
    }
  };
}

module.exports = getInactiveOwnersHandler;
