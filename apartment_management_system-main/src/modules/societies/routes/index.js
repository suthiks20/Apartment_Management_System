const handlers = require('../handlers');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/societies',
    schema: {
      tags: ['SOCIETIES'],
      querystring: { type: 'object', properties: { is_active: { type: 'boolean' } } },
      response: { 200: { type: 'array', items: { type: 'object', additionalProperties: true } } }
    },
    handler: handlers.getAll(fastify)
  });
};
