const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllComplaints = {
  tags: ['COMPLAINTS'],
  summary: 'List complaints',
  description: 'Returns paginated complaints for a society with optional filters.',
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      society_id:  { type: 'integer' },
      status:      { type: 'string', enum: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
      priority:    { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
      complaint_type: { type: 'string', enum: ['USER', 'MANAGEMENT'] },
      cat_id:      { type: 'string', format: 'uuid' },
      sla_breach:  { type: 'string', enum: ['true', 'false'] },
      escalated:   { type: 'string', enum: ['true', 'false'] },
      assigned:    { type: 'string', enum: ['true', 'false'] },
      unit_id:     { type: 'integer' },
      assigned_to:  { type: 'string', format: 'uuid' },
      unit_number:  { type: 'string' },
      created_date: { type: 'string' },
      search:       { type: 'string' },
      block_name:   { type: 'string' },
      floor:        { type: 'string' },
      page:         { type: 'integer', minimum: 1, default: 1 },
      page_size:    { type: 'integer', minimum: 1, default: 10 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { type: 'object', additionalProperties: true }
        },
        meta: {
          type: 'object',
          properties: {
            pagination: {
              type: 'object',
              properties: {
                total:       { type: 'integer' },
                page:        { type: 'integer' },
                page_size:   { type: 'integer' },
                total_pages: { type: 'integer' }
              }
            }
          }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getAllComplaints;
