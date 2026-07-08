const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const putUpdateCategory = {
  tags: ['COMPLAINTS'],
  summary: 'Update a complaint category',
  description: 'Updates category name, SLA hours, escalation hours, or active status.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      category_name:    { type: 'string', minLength: 2, maxLength: 100 },
      sla_hours:        { type: 'integer', minimum: 1 },
      escalation_hours: { type: 'integer', minimum: 2 },
      is_active:        { type: 'boolean' }
    }
  },
  response: {
    200: {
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

module.exports = putUpdateCategory;
