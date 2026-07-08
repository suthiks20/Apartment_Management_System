const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const notificationItem = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    time: { type: ['string', 'null'] },
    icon: { type: 'string' },
    color: { type: 'string' },
    is_read: { type: 'boolean' },
    action: {
      type: 'object',
      properties: {
        label: { type: 'string' },
        route: { type: 'string' },
      },
    },
  },
};

const getMobileNotifications = {
  tags: ['MOBILE'],
  summary: 'Mobile Notification Center (aggregated)',
  description: [
    'Notification Center payload for the mobile app: unread count, tab counts',
    'and critical/important/general sections. Every item is projected from',
    'existing modules (SOS alerts, assets, compliance, residents, visitors,',
    'complaints, payments, deliveries) - no fabricated data. Categories with',
    'no real data source (amenity bookings, staff licence expiry) are',
    'omitted. Read state is not persisted - see PUT routes below.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            unread_count: { type: 'integer' },
            tabs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  count: { type: 'integer' },
                },
              },
            },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  type: { type: 'string' },
                  items: { type: 'array', items: notificationItem },
                },
              },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

const putMarkNotificationRead = {
  tags: ['MOBILE'],
  summary: 'Mark one mobile notification as read',
  description: [
    'Notifications are generated dynamically from live data on every GET',
    'request - there is no notifications table to persist read state in.',
    'This endpoint accepts the request and reports success so the mobile',
    'client is not broken, but the flag is not stored: the item will still',
    'be returned (is_read: false) on the next GET call.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            is_read: { type: 'boolean' },
            persisted: { type: 'boolean' },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

const putMarkAllNotificationsRead = {
  tags: ['MOBILE'],
  summary: 'Mark all mobile notifications as read',
  description: [
    'Same limitation as PUT /:id/read - notifications are re-derived from',
    'source tables on every request, so there is nothing to persist. Returns',
    'success without breaking the API.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            is_read: { type: 'boolean' },
            persisted: { type: 'boolean' },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = {
  getMobileNotifications,
  putMarkNotificationRead,
  putMarkAllNotificationsRead,
};
