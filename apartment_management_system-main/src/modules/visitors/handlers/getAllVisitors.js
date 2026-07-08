const getAllVisitorsService = require("../services/getAllVisitors");

function getAllVisitorsHandler(fastify) {
  const doGetAll = getAllVisitorsService(fastify);
  return async (request, reply) => {
    try {
      const { query, logTrace } = request;
      const response = await doGetAll({ query, user: request.user, logTrace });
      return reply.code(200).send(response);
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in getAllVisitors handler');
      return reply.code(500).send({ 
        error: true, 
        message: error.message || 'Failed to fetch visitors',
        code: 500 
      });
    }
  };
}

module.exports = getAllVisitorsHandler;
