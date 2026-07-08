const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getBlocks = {
  tags: ['UNITS'],
  summary: 'Get all active blocks for a society',
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        data: {
          type: 'array',
          items: { type: 'object', additionalProperties: true }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getBlocks;
