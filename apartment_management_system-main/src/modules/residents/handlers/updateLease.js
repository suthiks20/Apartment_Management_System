const updateLeaseService = require('../services/updateLease');

function updateLeaseHandler(fastify) {

  const updateLease = updateLeaseService(fastify);

  return async (request, reply) => {

    const { params, body, logTrace } = request;

    const response = await updateLease({
      params,
      body,
      logTrace,
    });

    return reply.code(200).send(response);
  };
}

module.exports = updateLeaseHandler;