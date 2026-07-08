const createStaffService = require("../services/create");

function createStaffHandler(fastify) {
  const createStaff = createStaffService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createStaff({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createStaffHandler;
