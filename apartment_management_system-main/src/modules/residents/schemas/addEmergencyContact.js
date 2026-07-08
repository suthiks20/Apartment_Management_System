const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postAddEmergencyContact = {
  tags: ['RESIDENTS'],
  summary: 'Add an emergency contact to a resident',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['contact_name', 'relationship', 'mobile'],
    additionalProperties: false,
    properties: {
      contact_name: { type: 'string', minLength: 1, maxLength: 150 },
      relationship: { type: 'string', minLength: 1, maxLength: 50 },
      mobile: { type: 'string', minLength: 10, maxLength: 15 },
      is_primary: { type: 'boolean', default: false }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        resident_id: { type: 'string', format: 'uuid' },
        society_id: { type: 'integer' },
        contact_name: { type: 'string' },
        relationship: { type: 'string' },
        mobile: { type: 'string' },
        is_primary: { type: 'boolean' },
        is_active: { type: 'boolean' },
        created_at: { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postAddEmergencyContact;
