const {
  mobileResidentDashboardHandler,
  mobileResidentProfileGetHandler,
  mobileResidentProfileUpdateHandler,
  mobileResidentHomeHandler,
  mobileResidentBillsHandler,
  mobileResidentNotificationsHandler,
  mobileResidentComplaintsHandler,
  mobileResidentAmenitiesHandler,
  mobileResidentVisitorsHandler,
  mobileResidentVisitorFormHandler,
  mobileResidentSosHandler,
  mobileResidentSosHistoryHandler,
  mobileResidentCommunityHandler,
  mobileResidentVotingHandler,
  mobileResidentMessagesHandler,
} = require('./controller');
const {
  getMobileResidentDashboard,
  getMobileResidentHome,
  getMobileResidentBills,
  getMobileResidentNotifications,
  getMobileResidentComplaints,
  getMobileResidentAmenities,
  getMobileResidentVisitors,
  getMobileResidentVisitorForm,
  getMobileResidentSos,
  getMobileResidentSosHistory,
  getMobileResidentCommunity,
  getMobileResidentVoting,
  getMobileResidentMessages,
  getMobileResidentProfile,
  putMobileResidentProfile,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/home',
    schema: getMobileResidentHome,
    handler: mobileResidentHomeHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/dashboard',
    schema: getMobileResidentDashboard,
    handler: mobileResidentDashboardHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/bills',
    schema: getMobileResidentBills,
    handler: mobileResidentBillsHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/notifications',
    schema: getMobileResidentNotifications,
    handler: mobileResidentNotificationsHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/complaints',
    schema: getMobileResidentComplaints,
    handler: mobileResidentComplaintsHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/amenities',
    schema: getMobileResidentAmenities,
    handler: mobileResidentAmenitiesHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/visitors',
    schema: getMobileResidentVisitors,
    handler: mobileResidentVisitorsHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/visitor-form',
    schema: getMobileResidentVisitorForm,
    handler: mobileResidentVisitorFormHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/sos',
    schema: getMobileResidentSos,
    handler: mobileResidentSosHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/sos/history',
    schema: getMobileResidentSosHistory,
    handler: mobileResidentSosHistoryHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/community',
    schema: getMobileResidentCommunity,
    handler: mobileResidentCommunityHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/voting',
    schema: getMobileResidentVoting,
    handler: mobileResidentVotingHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/messages',
    schema: getMobileResidentMessages,
    handler: mobileResidentMessagesHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/profile',
    schema: getMobileResidentProfile,
    handler: mobileResidentProfileGetHandler(fastify),
  });

  fastify.route({
    method: 'PUT',
    url: '/profile',
    schema: putMobileResidentProfile,
    handler: mobileResidentProfileUpdateHandler(fastify),
  });
};
