const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileSuperAdminDashboard = {
  tags: ['MOBILE'],
  summary: 'Super Admin Dashboard (aggregated, cross-society)',
  description: 'Reuses societies/services/getAll.js, which already returns per-society occupancy stats. SUPER_ADMIN only.',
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
            summary: {
              type: 'object',
              properties: {
                total_societies: { type: 'integer' },
                total_blocks: { type: 'integer' },
                total_units: { type: 'integer' },
                occupied_units: { type: 'integer' },
                overall_occupancy_pct: { type: 'integer' },
              },
            },
            societies: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = { getMobileSuperAdminDashboard };
