const {
  getMobileNotificationsHandler,
  markNotificationReadHandler,
  markAllNotificationsReadHandler,
} = require('./controller');
const {
  getMobileNotifications,
  putMarkNotificationRead,
  putMarkAllNotificationsRead,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '',
    schema: getMobileNotifications,
    handler: getMobileNotificationsHandler(fastify),
  });

  fastify.route({
    method: 'PUT',
    url: '/read-all',
    schema: putMarkAllNotificationsRead,
    handler: markAllNotificationsReadHandler(fastify),
  });

  fastify.route({
    method: 'PUT',
    url: '/:id/read',
    schema: putMarkNotificationRead,
    handler: markNotificationReadHandler(fastify),
  });
};
