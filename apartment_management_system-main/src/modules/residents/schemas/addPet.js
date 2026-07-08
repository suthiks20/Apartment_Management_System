const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postAddPet = {
  tags: ['RESIDENTS'],
  summary: 'Add a pet to a resident',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['pet_name', 'species'],
    additionalProperties: true,
    properties: {
      pet_name:         { type: 'string', minLength: 1, maxLength: 80 },
      species:          { type: 'string', enum: ['DOG','CAT','BIRD','FISH','RABBIT','HAMSTER','TURTLE','SNAKE','OTHER'] },
      breed:            { type: ['string', 'null'], maxLength: 80 },
      nickname:         { type: ['string', 'null'], maxLength: 80 },
      color:            { type: ['string', 'null'], maxLength: 40 },
      gender:           { type: ['string', 'null'] },
      age_years:        { type: ['number', 'null'] },
      weight_kg:        { type: ['number', 'null'] },
      is_vaccinated:    { type: ['boolean', 'null'] },
      vaccination_date: { type: ['string', 'null'] },
      medical_notes:    { type: ['string', 'null'] },
      is_aggressive:    { type: ['boolean', 'null'] },
      notes:            { type: ['string', 'null'] },
      photo_url:        { type: ['string', 'null'], maxLength: 500 },
      vaccine_cert_url: { type: ['string', 'null'], maxLength: 500 },
    }
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        id:               { type: 'string', format: 'uuid' },
        resident_id:      { type: 'string', format: 'uuid' },
        unit_id:          { type: 'integer' },
        society_id:       { type: 'integer' },
        pet_name:         { type: 'string' },
        species:          { type: 'string' },
        breed:            { type: 'string', nullable: true },
        vaccination_date: { type: 'string', nullable: true },
        is_active:        { type: 'boolean' },
        created_at:       { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postAddPet;
