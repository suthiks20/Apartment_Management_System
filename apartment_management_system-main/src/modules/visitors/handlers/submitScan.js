const svcFactory = require("../services/submitScan");
function submitScanHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => {
    try {
      console.log("submitScan handler - Request Params:", request.params);
      console.log("submitScan handler - Request Body:", request.body);
      console.log("submitScan handler - User:", { user_id: request.user?.user_id, society_id: request.user?.society_id });
    } catch (e) {
      // ignore logging errors
    }
    return reply.code(200).send(await svc({ params: request.params, body: request.body, user: request.user, logTrace: request.logTrace }));
  };
}
module.exports = submitScanHandler;
