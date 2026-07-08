const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getComplaintsDashboard = {
  tags: ['COMPLAINTS'],
  summary: 'Complaints dashboard',
  description: 'Returns aggregate statistics: counts by status, SLA breach rate, top categories by volume, and average resolution time.',
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      society_id: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        total_complaints:     { type: 'integer' },
        by_status: {
          type: 'object',
          properties: {
            OPEN:        { type: 'integer' },
            ASSIGNED:    { type: 'integer' },
            IN_PROGRESS: { type: 'integer' },
            RESOLVED:    { type: 'integer' },
            CLOSED:      { type: 'integer' }
          }
        },
        sla_breach_count:     { type: 'integer' },
        sla_breach_rate:      { type: 'string' },
        critical_count:       { type: 'integer' },
        escalated_count:      { type: 'integer' },
        assigned_count:       { type: 'integer' },
        unassigned_count:     { type: 'integer' },
        top_categories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category_name: { type: 'string' },
              count:         { type: 'integer' }
            }
          }
        },
        avg_resolution_hours: { type: 'integer', nullable: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = getComplaintsDashboard;
