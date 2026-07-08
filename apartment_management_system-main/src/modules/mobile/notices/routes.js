const { mobileNoticesListHandler, mobileNoticeGetHandler } = require('./controller');
const { getMobileNoticesList, getMobileNoticeById } = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileNoticesList, handler: mobileNoticesListHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileNoticeById, handler: mobileNoticeGetHandler(fastify) });
};
