const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-03: Refresh access token via token rotation. */
const postRefresh = {
  tags: ['AUTH'],
  summary: 'Refresh access token',
  description: 'UC-M11-03: Refresh the JWT using a valid refresh token (token rotation).',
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
        access_token:  { type: 'string' },
        refresh_token: { type: 'string' },
        token_type:    { type: 'string' },
        expires_in:    { type: 'integer' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postRefresh;
