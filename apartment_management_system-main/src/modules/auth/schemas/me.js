const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** GET /auth/me — returns the currently authenticated user. */
const getMe = {
  tags: ['AUTH'],
  summary: 'Get current user',
  description: 'Returns the user record for the bearer token owner.',
  security: [{ bearerAuth: [] }],
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            id:            { type: 'string', format: 'uuid' },
            full_name:     { type: 'string' },
            email:         { type: 'string' },
            mobile:        { type: 'string', nullable: true },
            role:          { type: 'string' },
            role_id:       { type: 'string', nullable: true },
            society_id:    { type: 'integer', nullable: true },
            is_active:     { type: 'boolean' },
            mfa_enabled:   { type: 'boolean' },
            last_login_at: { type: 'string', format: 'date-time', nullable: true },
            created_at:    { type: 'string', format: 'date-time' },
            permissions:   { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getMe;