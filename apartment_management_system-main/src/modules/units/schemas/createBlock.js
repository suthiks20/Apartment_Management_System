const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateBlock = {
  tags: ['UNITS'],
  summary: 'Create a new block in a society',
  body: {
    type: 'object',
    required: ['society_id', 'block_name'],
    additionalProperties: false,
    properties: {
      society_id: { type: 'integer' },
      block_name: { type: 'string', minLength: 1, maxLength: 50 },
      total_floors: { type: 'integer', minimum: 1, default: 1 },
      description: { type: 'string', maxLength: 500 }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        block_id: { type: 'integer' },
        society_id: { type: 'integer' },
        block_name: { type: 'string' },
        total_floors: { type: 'integer' },
        description: { type: 'string', nullable: true },
        is_active: { type: 'boolean' },
        created_at: { type: 'string', nullable: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = postCreateBlock;
