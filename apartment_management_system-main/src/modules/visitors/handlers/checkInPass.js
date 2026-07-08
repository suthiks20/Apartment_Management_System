const checkInPassService = require("../services/checkInPass");

function checkInPassHandler(fastify) {
  const doCheckInPass = checkInPassService(fastify);
  return async function (request, reply) {
    const { params, body } = request;
    const logTrace = request.headers["x-log-trace"] || null;
    try {
      const result = await doCheckInPass({ params, body: body ?? {}, user: request.user, logTrace });
      return reply.code(200).send(result);
    } catch (err) {
      throw err;
    }
  };
}

module.exports = checkInPassHandler;
