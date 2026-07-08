const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateLease = {
  tags: ['RESIDENTS'],
  summary: 'Create a lease agreement for a tenant resident',
  body: {
    type: 'object',
    required: ['resident_id', 'lease_start'],
    additionalProperties: true,
    properties: {
      resident_id:        { type: ['string', 'integer'] },
      tenant_resident_id: { type: ['string', 'integer', 'null'] },
      owner_resident_id:  { type: ['string', 'integer', 'null'] },
      society_id:         { type: ['integer', 'string', 'null'] },
      lease_start:        { type: 'string' },   // removed format:'date' — validated in service
      lease_end:          { type: ['string', 'null'] },
      rent_monthly:       { type: ['number', 'string', 'null'] },
      security_deposit:   { type: ['number', 'string', 'null'] },
      lease_url:          { type: ['string', 'null'], maxLength: 500 },
    }
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
    }
  }
};

module.exports = postCreateLease;