const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postSubmitRating = {
  tags: ['COMPLAINTS'],
  summary: 'Submit resident rating',
  description: 'Allows a resident to rate a RESOLVED complaint (1–5 stars). Auto-closes the complaint on submission.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['resident_rating'],
    additionalProperties: false,
    properties: {
      resident_rating:   { type: 'integer', minimum: 1, maximum: 5 },
      resident_feedback: { type: 'string', maxLength: 500 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id:                { type: 'string', format: 'uuid' },
        status:            { type: 'string' },
        resident_rating:   { type: 'integer', nullable: true },
        resident_feedback: { type: 'string', nullable: true },
        updated_at:        { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postSubmitRating;
