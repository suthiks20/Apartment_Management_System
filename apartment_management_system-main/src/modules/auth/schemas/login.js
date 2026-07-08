const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-02: Login and receive JWT tokens. */
const postLogin = {
  tags: ['AUTH'],
  summary: 'Login',
  description: 'UC-M11-02: Authenticate a user and return JWT + refresh token.',
  body: {
    type: 'object',
    required: ['email', 'password'],
    additionalProperties: false,
    properties: {
      email:    { type: 'string', format: 'email' },
      password: { type: 'string', minLength: 1 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        access_token:  { type: 'string' },
        refresh_token: { type: 'string' },
        token_type:    { type: 'string' },
        expires_in:    { type: 'integer' },
        user: {
          type: 'object',
          properties: {
            id:          { type: 'string', format: 'uuid' },
            full_name:   { type: 'string' },
            email:       { type: 'string' },
            role:        { type: 'string' },
            role_id:     { type: 'string', nullable: true },
            society_id:  { type: 'integer', nullable: true },
            permissions: { type: 'array', items: { type: 'string' } }
          }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = postLogin;
