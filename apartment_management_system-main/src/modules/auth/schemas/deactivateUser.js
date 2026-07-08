const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-08: Deactivate a user account and revoke all sessions. */
const putDeactivateUser = {
  tags: ['USERS'],
  summary: 'Deactivate user',
  description: 'UC-M11-08: Deactivate a user account and revoke all their sessions.',
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = putDeactivateUser;
