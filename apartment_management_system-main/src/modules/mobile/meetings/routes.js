const { mobileMeetingsListHandler, mobileMeetingGetHandler } = require('./controller');
const { getMobileMeetingsList, getMobileMeetingById } = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileMeetingsList, handler: mobileMeetingsListHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileMeetingById, handler: mobileMeetingGetHandler(fastify) });
};
