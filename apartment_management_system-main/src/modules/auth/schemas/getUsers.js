const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-05: List users with optional filters. */
const getUsers = {
  tags: ['USERS'],
  summary: 'List all users',
  description: 'UC-M11-05: List users. SUPER_ADMIN sees all; ADMIN sees own society only.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      role:      { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'SECURITY', 'RESIDENT'] },
      is_active: { type: 'boolean' },
      page:      { type: 'integer', minimum: 1, default: 1 },
      pageSize:  { type: 'integer', minimum: 1, default: 10 }
    }
  },
  response: {
    200: {
      type: 'array',
      items: { type: 'object' }
    },
    ...errorSchemas
  }
};

module.exports = getUsers;
