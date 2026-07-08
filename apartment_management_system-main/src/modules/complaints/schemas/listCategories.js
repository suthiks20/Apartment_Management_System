const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getAllCategories = {
  tags: ['COMPLAINTS'],
  summary: 'List complaint categories',
  description: 'Returns all complaint categories for a society. Pass include_inactive=true to include soft-deleted categories.',
  querystring: {
    type: 'object',
    required: ['society_id'],
    additionalProperties: false,
    properties: {
      society_id:       { type: 'integer' },
      include_inactive: { type: 'string', enum: ['true', 'false'], default: 'false' }
    }
  },
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id:               { type: 'string', format: 'uuid' },
          society_id:       { type: 'integer' },
          category_name:    { type: 'string' },
          sla_hours:        { type: 'integer' },
          escalation_hours: { type: 'integer' },
          is_active:        { type: 'boolean' },
          created_at:       { type: 'string' },
          updated_at:       { type: 'string' }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getAllCategories;
