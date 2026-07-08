const svcFactory = require("../services/createQrPoint");
function createQrPointHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => {
    console.log("REQ BODY:", request.body);
    console.log("REQ USER:", request.user);
    const result = await svc({ body: request.body, user: request.user, logTrace: request.logTrace });
    console.log("SERVICE RESULT:", result);
    return reply.code(201).send(result);
  };
}
module.exports = createQrPointHandler;
