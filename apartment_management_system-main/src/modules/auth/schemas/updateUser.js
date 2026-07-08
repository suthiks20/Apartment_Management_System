const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-07: Update user profile fields. */
const putUpdateUser = {
  tags: ['USERS'],
  summary: 'Update user',
  description: 'UC-M11-07: Update user profile fields.',
  security: [{ bearerAuth: [] }],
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
    properties: {
      full_name:   { type: 'string', minLength: 2, maxLength: 150 },
      mobile:      { type: 'string', pattern: '^[6-9][0-9]{9}$' },
      password:    { type: 'string', minLength: 8, maxLength: 100 },
      role:        { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'SECURITY', 'RESIDENT'] },
      society_id:  { type: 'integer', nullable: true },
      mfa_enabled: { type: 'boolean' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id:         { type: 'string', format: 'uuid' },
        full_name:  { type: 'string' },
        email:      { type: 'string' },
        mobile:     { type: 'string' },
        role:       { type: 'string' },
        society_id: { type: 'integer', nullable: true },
        is_active:  { type: 'boolean' },
        updated_at: { type: 'string', format: 'date-time' }
      }
    },
    ...errorSchemas
  }
};

module.exports = putUpdateUser;
