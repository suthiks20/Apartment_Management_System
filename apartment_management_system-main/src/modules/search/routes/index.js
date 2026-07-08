module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/search',
    schema: {
      tags: ['SEARCH'],
      summary: 'Global search across residents, units, and complaints',
      querystring: {
        type: 'object',
        required: ['q'],
        properties: {
          q:          { type: 'string', minLength: 1 },
          society_id: { type: 'integer' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            residents:  { type: 'array', items: { type: 'object', additionalProperties: true } },
            units:      { type: 'array', items: { type: 'object', additionalProperties: true } },
            complaints: { type: 'array', items: { type: 'object', additionalProperties: true } }
          }
        }
      }
    },
    handler: async (request, reply) => {
      const knex = await fastify.knex;
      const q = String(request.query.q).trim();
      const term = `%${q}%`;

      let society_id = request.query.society_id ?? request.user.society_id;
      if (!society_id) {
        const first = await knex('societies').select('society_id').orderBy('society_id').first();
        society_id = first?.society_id ?? 1;
      }

      const [residents, units, complaints] = await Promise.all([
        knex('residents as r')
          .join('units as u', 'r.unit_id', 'u.unit_id')
          .join('blocks as b', 'u.block_id', 'b.block_id')
          .where('r.society_id', society_id)
          .whereNull('r.deleted_at')
          .where(fn => {
            fn.whereILike('r.full_name', term)
              .orWhereILike('r.email', term)
              .orWhereILike('r.mobile_primary', term);
          })
          .select(knex.raw('r.resident_id::text AS id'), 'r.full_name', 'r.email', 'r.mobile_primary', 'r.resident_type',
                  'u.unit_number', 'b.block_name')
          .limit(10),

        knex('units as u')
          .join('blocks as b', 'u.block_id', 'b.block_id')
          .where('u.society_id', society_id)
          .whereILike('u.unit_number', term)
          .select('u.unit_id', 'u.unit_number', 'u.unit_type', 'u.occupancy_status', 'b.block_name')
          .limit(10),

        knex('complaints')
          .where('society_id', society_id)
          .whereILike('title', term)
          .select('complaint_id', 'title', 'status', 'category', 'created_at')
          .limit(10),
      ]);

      return reply.code(200).send({ residents, units, complaints });
    }
  });
};
