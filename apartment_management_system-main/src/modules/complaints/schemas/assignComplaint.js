const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const putAssignComplaint = {
  tags: ['COMPLAINTS'],
  summary: 'Assign a complaint to staff',
  description: 'Assigns an OPEN complaint to a staff member. Transitions status OPEN → ASSIGNED.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['assigned_to'],
    additionalProperties: false,
    properties: {
      assigned_to: { type: 'string', format: 'uuid' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id:          { type: 'string', format: 'uuid' },
        status:      { type: 'string' },
        assigned_to: { type: 'string' },
        assigned_at: { type: 'string' },
        updated_at:  { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = putAssignComplaint;
