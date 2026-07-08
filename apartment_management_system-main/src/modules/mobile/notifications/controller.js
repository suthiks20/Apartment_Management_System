const mobileNotificationsService = require('./service');
const { mobileSuccessResponse } = require('../common/response');

async function resolveSocietyId(fastify, request) {
  let society_id = request.query.society_id ?? request.user.society_id;
  if (!society_id) {
    const knex = await fastify.knex;
    const first = await knex('societies').select('society_id').orderBy('society_id').first();
    society_id = first?.society_id ?? 1;
  }
  return Number(society_id);
}

function getMobileNotificationsHandler(fastify) {
  const { getNotifications } = mobileNotificationsService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);

      const data = await getNotifications({ society_id, user: request.user, logTrace });

      return reply.code(200).send(mobileSuccessResponse(data, 'Notifications fetched successfully'));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile notifications handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to fetch mobile notifications',
        code: 500,
      });
    }
  };
}

function markNotificationReadHandler(fastify) {
  const { markAsRead } = mobileNotificationsService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await markAsRead({ id: request.params.id, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Notification marked as read'));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile mark-notification-read handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to mark notification as read',
        code: 500,
      });
    }
  };
}

function markAllNotificationsReadHandler(fastify) {
  const { markAllAsRead } = mobileNotificationsService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await markAllAsRead({ logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'All notifications marked as read'));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile mark-all-notifications-read handler');
      return reply.code(500).send({
        error: true,
        message: error.message || 'Failed to mark notifications as read',
        code: 500,
      });
    }
  };
}

module.exports = {
  getMobileNotificationsHandler,
  markNotificationReadHandler,
  markAllNotificationsReadHandler,
};
