const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileAdminDashboard = {
  tags: ['MOBILE'],
  summary: 'Mobile Admin Dashboard (lean)',
  description: [
    'Minimal aggregated payload for the mobile admin dashboard screen only:',
    'summary tiles, pending approvals and static quick-access links.',
    'Values are projected from the operations command center and finance',
    'dashboard services - no new business logic, no full web payloads.',
    'pending_approvals is currently always empty - no admin approval-queue',
    'workflow exists in this codebase yet.',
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
            summary: {
              type: 'object',
              properties: {
                total_units: { type: 'integer' },
                occupied_units: { type: 'integer' },
                vacant_units: { type: 'integer' },
                active_staff: { type: 'integer' },
                vendors: { type: 'integer' },
                open_complaints: { type: 'integer' },
                monthly_income: { type: 'number' },
              },
            },
            pending_approvals: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: { type: 'string' },
                  title: { type: 'string' },
                  subtitle: { type: 'string' },
                  action: { type: 'string' },
                },
              },
            },
            quick_access: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  route: { type: 'string' },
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

module.exports = { getMobileAdminDashboard };
