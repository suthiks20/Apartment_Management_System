const svcFactory = require("../services/getPatrolHistory");
function getPatrolHistoryHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => {
    try {
      request.log.info({
        module: "PATROL",
        layer: "CONTROLLER",
        operation: "GET_HISTORY",
        query: request.query,
        user_id: request.user && request.user.user_id,
        society_id: request.user && request.user.society_id,
        logTrace: request.logTrace
      });
      return reply.code(200).send(await svc({ query: request.query, user: request.user, logTrace: request.logTrace }));
    } catch (error) {
      request.log.error({
        module: "PATROL",
        layer: "CONTROLLER",
        operation: "GET_HISTORY_FAILED",
        query: request.query,
        err: {
          message: error.message,
          stack: error.stack,
          code: error.code
        },
        logTrace: request.logTrace
      });
      throw error;
    }
  };
}
module.exports = getPatrolHistoryHandler;
