const commandCenterService = require('../services/commandCenter');

function commandCenterHandler(fastify) {
  const getCommandCenter = commandCenterService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;

      let society_id = request.query.society_id ?? request.user.society_id;
      if (!society_id) {
        const knex = await fastify.knex;
        const first = await knex('societies').select('society_id').orderBy('society_id').first();
        society_id = first?.society_id ?? 1;
      }

      const data = await getCommandCenter({ society_id: Number(society_id), logTrace });
      return reply.code(200).send({ data });
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in command center handler');
      return reply.code(500).send({
        error:   true,
        message: error.message || 'Failed to fetch command center data',
        code:    500,
      });
    }
  };
}

module.exports = commandCenterHandler;
