const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

/** UC-M11-09: Retrieve paginated audit logs. */
const getAuditLogs = {
  tags: ['AUDIT'],
  summary: 'Get audit logs',
  description: 'UC-M11-09: Retrieve paginated audit logs. SUPER_ADMIN sees all; ADMIN sees own society.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      user_id:     { type: 'string', format: 'uuid' },
      entity_type: { type: 'string' },
      action:      { type: 'string' },
      from_date:   { type: 'string', format: 'date' },
      to_date:     { type: 'string', format: 'date' },
      page:        { type: 'integer', minimum: 1, default: 1 },
      pageSize:    { type: 'integer', minimum: 1, maximum: 100, default: 10 }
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

module.exports = getAuditLogs;
