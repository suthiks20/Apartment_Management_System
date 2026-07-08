const createBlockService = require('../services/createBlock');

function createBlockHandler(fastify) {
  const createBlock = createBlockService(fastify);
  return async (request, reply) => {
    const raw = request.body;
    const body = { ...raw, society_id: Number(raw.society_id ?? request.user?.society_id ?? 1), total_floors: Number(raw.total_floors ?? 1) };
    const response = await createBlock({ body, logTrace: request.logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createBlockHandler;
