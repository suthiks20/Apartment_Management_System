const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const putUpdateComplaintStatus = {
  tags: ['COMPLAINTS'],
  summary: 'Update complaint status',
  description: 'Advances the complaint status through the state machine: OPEN→ASSIGNED→IN_PROGRESS→RESOLVED→CLOSED. resolution_notes required when transitioning to RESOLVED.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['status'],
    additionalProperties: false,
    properties: {
      status:           { type: 'string', enum: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
      resolution_notes: { type: 'string', minLength: 10, maxLength: 2000 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id:               { type: 'string', format: 'uuid' },
        status:           { type: 'string' },
        resolved_at:      { type: 'string', nullable: true },
        resolution_notes: { type: 'string', nullable: true },
        sla_breach:       { type: 'boolean' },
        updated_at:       { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = putUpdateComplaintStatus;
