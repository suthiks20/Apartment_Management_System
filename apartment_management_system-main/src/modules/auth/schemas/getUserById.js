const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-06: Retrieve a single user by UUID. */
const getUserById = {
  tags: ['USERS'],
  summary: 'Get user by ID',
  description: 'UC-M11-06: Retrieve a single user by their UUID.',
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
        id:             { type: 'string', format: 'uuid' },
        full_name:      { type: 'string' },
        email:          { type: 'string' },
        mobile:         { type: 'string' },
        role:           { type: 'string' },
        society_id:     { type: 'integer', nullable: true },
        is_active:      { type: 'boolean' },
        mfa_enabled:    { type: 'boolean' },
        last_login_at:  { type: 'string', format: 'date-time', nullable: true },
        created_at:     { type: 'string', format: 'date-time' }
      }
    },
    ...errorSchemas
  }
};

module.exports = getUserById;
