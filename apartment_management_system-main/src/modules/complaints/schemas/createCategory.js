const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateCategory = {
  tags: ['COMPLAINTS'],
  summary: 'Create a complaint category',
  description: 'Creates a complaint category for a society. Category name must be unique per society.',
  body: {
    type: 'object',
    required: ['society_id', 'category_name'],
    additionalProperties: false,
    properties: {
      society_id:       { type: 'integer' },
      category_name:    { type: 'string', minLength: 2, maxLength: 100 },
      sla_hours:        { type: 'integer', minimum: 1, default: 48 },
      escalation_hours: { type: 'integer', minimum: 2, default: 72 }
    }
  },
  response: {
    201: {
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
    },
    ...errorSchemas
  }
};

module.exports = postCreateCategory;
