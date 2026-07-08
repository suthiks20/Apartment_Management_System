const svcFactory = require("../services/startPatrol");
function startPatrolHandler(fastify) {
  const svc = svcFactory(fastify);
  return async (request, reply) => {
    console.log("Request Body:", request.body);
    console.log("Body Society:", request.body?.society_id);
    console.log("User Society:", request.user?.society_id);
    return reply.code(201).send(await svc({ body: request.body, user: request.user, logTrace: request.logTrace }));
  };
}
module.exports = startPatrolHandler;
