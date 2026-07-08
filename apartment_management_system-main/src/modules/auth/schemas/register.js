const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-01: Register a new user (SUPER_ADMIN only). */
const postRegister = {
  tags: ['AUTH'],
  summary: 'Register a new user',
  description: 'UC-M11-01: Create a new user account. Restricted to SUPER_ADMIN only.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    required: ['full_name', 'email', 'mobile', 'password', 'role'],
    additionalProperties: false,
    properties: {
      full_name:  { type: 'string', minLength: 2, maxLength: 150 },
      email:      { type: 'string', format: 'email' },
      mobile:     { type: 'string', pattern: '^[6-9][0-9]{9}$' },
      password:   { type: 'string', minLength: 8, maxLength: 100 },
      role:       { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'SECURITY', 'RESIDENT'] },
      society_id: { type: 'integer', nullable: true }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id:         { type: 'string', format: 'uuid' },
        full_name:  { type: 'string' },
        email:      { type: 'string' },
        mobile:     { type: 'string' },
        role:       { type: 'string' },
        society_id: { type: 'integer', nullable: true },
        is_active:  { type: 'boolean' },
        created_at: { type: 'string', format: 'date-time' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postRegister;
