const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-04: Logout and revoke the refresh token. */
const postLogout = {
  tags: ['AUTH'],
  summary: 'Logout',
  description: 'UC-M11-04: Revoke the refresh token and end the session.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['refresh_token'],
    additionalProperties: false,
    properties: {
      refresh_token: { type: 'string' }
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

module.exports = postLogout;
