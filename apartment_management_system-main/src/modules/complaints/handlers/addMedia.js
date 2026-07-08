const addMediaService = require('../services/addMedia');

function addMediaHandler(fastify) {
  const addMedia = addMediaService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await addMedia({ params, body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = addMediaHandler;
