const createLeaseService = require('../services/createLease');

function createLeaseHandler(fastify) {
  const createLease = createLeaseService(fastify);
  return async (request, reply) => {
    const { body, logTrace } = request;
    const response = await createLease({ body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createLeaseHandler;
