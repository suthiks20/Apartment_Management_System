const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileComplaintsAnalytics = {
  tags: ['MOBILE'],
  summary: 'Mobile Complaints Analytics (aggregated)',
  description: [
    'Single aggregated payload for the mobile complaints analytics screen.',
    'Combines complaints dashboard stats and a short list of recent complaint logs.',
    'Pure aggregation - no new business logic.',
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
          additionalProperties: true,
          properties: {
            summary: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                open: { type: 'integer' },
                critical: { type: 'integer' },
                resolved: { type: 'integer' },
                resolution_rate_pct: { type: 'integer' },
                avg_resolution_hours: { type: ['integer', 'null'] },
              },
            },
            sla: {
              type: 'object',
              properties: {
                breach_count: { type: 'integer' },
                breach_rate: { type: 'string' },
                escalated_count: { type: 'integer' },
              },
            },
            category_breakdown: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category_name: { type: 'string' },
                  count: { type: 'integer' },
                },
              },
            },
            recent_logs: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

const getMobileComplaintsList = {
  tags: ['MOBILE'],
  summary: 'Complaint Tracker (list)',
  description: 'Reuses complaints/services/listComplaints.js as-is, scoped to the caller\'s society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer' },
      status: { type: 'string' },
      priority: { type: 'string' },
      page: { type: 'integer' },
      page_size: { type: 'integer' },
    },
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

const getMobileComplaintById = {
  tags: ['MOBILE'],
  summary: 'Complaint Tracker (detail)',
  description: 'Reuses complaints/services/getComplaintById.js as-is.',
  security: [{ bearerAuth: [] }],
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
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

const postMobileComplaint = {
  tags: ['MOBILE'],
  summary: 'Complaint Create',
  description: 'Reuses complaints/services/createComplaint.js as-is; raised_by is auto-resolved from the caller\'s own resident_id when linked.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: { society_id: { type: 'integer' } },
  },
  body: {
    type: 'object',
    required: ['unit_id', 'cat_id', 'title', 'description'],
    properties: {
      unit_id: { type: 'integer' },
      cat_id: { type: 'string' },
      title: { type: 'string' },
      description: { type: 'string' },
      priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
      complaint_type: { type: 'string' },
      image_url: { type: 'string' },
      raised_by: { type: 'string' },
    },
  },
  response: {
    201: {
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

module.exports = { getMobileComplaintsAnalytics, getMobileComplaintsList, getMobileComplaintById, postMobileComplaint };
