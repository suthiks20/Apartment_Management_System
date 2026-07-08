const askCopilotService = require('../services/ask');

module.exports = async (fastify) => {
  const askCopilot = askCopilotService(fastify);


  // ── DEBUG: verify resident enrichment without calling AI ──────────────────
  fastify.route({
    method: 'GET',
    url: '/copilot/debug/resident',
    schema: {
      querystring: {
        type: 'object',
        properties: {
          name:       { type: 'string' },
          society_id: { type: 'integer' },
        },
      },
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const name      = (request.query.name || '').trim();
      const societyId = request.query.society_id ? Number(request.query.society_id) : null;

      let q = knex('residents as r')
        .leftJoin('units     as u', 'r.unit_id',    'u.unit_id')
        .leftJoin('blocks    as b', 'u.block_id',   'b.block_id')
        .leftJoin('societies as s', 'r.society_id', 's.society_id')
        .select(
          knex.raw('r.resident_id::text AS resident_id'),
          'r.full_name',
          'r.resident_type',
          'r.mobile_primary',
          'r.email',
          'r.society_id',
          'u.unit_id',
          'u.unit_number',
          'b.block_id',
          'b.block_name',
          's.society_name',
        )
        .whereNull('r.deleted_at')
        .limit(20);

      if (name)      q = q.whereILike('r.full_name', `%${name}%`);
      if (societyId) q = q.where('r.society_id', societyId);

      const rows = await q;
      return reply.send({ success: true, count: rows.length, data: rows });
    },
  });

  // ── MAIN AI PROXY ─────────────────────────────────────────────────────────
  fastify.route({
    method: 'POST',
    url: '/copilot/ask',
    schema: {
      body: {
        type: 'object',
        required: ['question', 'context'],
        properties: {
          question:            { type: 'string', maxLength: 500 },
          context:             { type: 'string', maxLength: 100000 },
          conversationHistory: { type: 'string', maxLength: 5000, default: '' },
          societyName:         { type: 'string', maxLength: 100, default: 'the society' },
        },
      },
    },
    handler: async (request, reply) => {
      const { question, context, conversationHistory = '', societyName = 'the society' } = request.body;
      const result = await askCopilot({ question, context, conversationHistory, societyName });
      return reply.status(result.status).send(result.body);
    },
  });
};
