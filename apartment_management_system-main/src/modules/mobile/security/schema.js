const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileSecurityDashboard = {
  tags: ['MOBILE'],
  summary: 'Mobile Security Dashboard (aggregated)',
  description: [
    'Single aggregated payload for the mobile security dashboard screen.',
    'Combines visitor/delivery/SOS counters, the active alert list and patrol counters.',
    'Pure aggregation - no new business logic.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
      date: { type: 'string', description: 'YYYY-MM-DD, defaults to today' },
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
          additionalProperties: true,
          properties: {
            visitors_today: { type: 'integer' },
            active_visitors: { type: 'integer' },
            pending_visitors: { type: 'integer' },
            delivery_pending_count: { type: 'integer' },
            active_alerts_count: { type: 'integer' },
            active_alerts: { type: 'array', items: { type: 'object', additionalProperties: true } },
            recent_visitors: { type: 'array', items: { type: 'object', additionalProperties: true } },
            recent_deliveries: { type: 'array', items: { type: 'object', additionalProperties: true } },
            patrol: {
              type: 'object',
              properties: {
                total_qr_points: { type: 'integer' },
                active_patrols: { type: 'integer' },
                completed_today: { type: 'integer' },
                incomplete_today: { type: 'integer' },
                abandoned_today: { type: 'integer' },
                unreviewed_fraud_flags: { type: 'integer' },
                recent_patrols: { type: 'array', items: { type: 'object', additionalProperties: true } },
              },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

// Scanner endpoints reuse the existing visitors module schemas verbatim.
const postMobileSecurityScanCheckIn = require('../../visitors/schemas/checkIn');
const postMobileSecurityScanCheckOut = require('../../visitors/schemas/checkOut');

const getMobileSecurityScanResidentQr = {
  tags: ['MOBILE'],
  summary: 'Security Scanner - verify a scanned resident QR',
  description: 'Reuses residents/services/verifyResidentQR.js as-is.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    required: ['token'],
    properties: { token: { type: 'string' } },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: { type: 'object', additionalProperties: true },
      },
    },
    ...errorSchemas,
  },
};

module.exports = {
  getMobileSecurityDashboard,
  postMobileSecurityScanCheckIn,
  postMobileSecurityScanCheckOut,
  getMobileSecurityScanResidentQr,
};
