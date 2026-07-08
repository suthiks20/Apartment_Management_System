const statsService = require('../services/stats');

function statsHandler(fastify) {
  const getStats = statsService(fastify);

  return async (request, reply) => {
    let society_id = request.query.society_id ?? request.user.society_id;
    if (!society_id) {
      const knex = await fastify.knex;
      const first = await knex('societies').select('society_id').orderBy('society_id').first();
      society_id = first?.society_id ?? 1;
    }
    const data = await getStats({ society_id });
    return reply.code(200).send(data);
  };
}

module.exports = statsHandler;
