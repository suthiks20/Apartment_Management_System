const mobileComplaintsAnalyticsHandler = require('./controller');
const {
  mobileComplaintsListHandler,
  mobileComplaintGetHandler,
  mobileComplaintCreateHandler,
} = require('./controller');
const {
  getMobileComplaintsAnalytics,
  getMobileComplaintsList,
  getMobileComplaintById,
  postMobileComplaint,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/analytics',
    schema: getMobileComplaintsAnalytics,
    handler: mobileComplaintsAnalyticsHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '',
    schema: getMobileComplaintsList,
    handler: mobileComplaintsListHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '',
    schema: postMobileComplaint,
    handler: mobileComplaintCreateHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/:id',
    schema: getMobileComplaintById,
    handler: mobileComplaintGetHandler(fastify),
  });
};
