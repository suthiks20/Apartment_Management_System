const svcFactory = require("../services/getPatrolScanLogs");
function getPatrolScanLogsHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => reply.code(200).send(await svc({ params: request.params, user: request.user, logTrace: request.logTrace }));
}
module.exports = getPatrolScanLogsHandler;
