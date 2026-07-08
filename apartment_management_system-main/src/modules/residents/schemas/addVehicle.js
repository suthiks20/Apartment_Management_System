const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postAddVehicle = {
  tags: ['RESIDENTS'],
  summary: 'Add a vehicle to a resident',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['resident_id', 'vehicle_type', 'registration_no'],
    additionalProperties: true,
    properties: {
      resident_id:     { type: 'string', format: 'uuid' },
      vehicle_type:    { type: 'string', enum: ['CAR','TWO_WHEELER','BICYCLE','BIKE','SCOOTER','TRUCK','OTHER'] },
      make:            { type: ['string', 'null'], maxLength: 80 },
      model:           { type: ['string', 'null'], maxLength: 80 },
      color:           { type: ['string', 'null'], maxLength: 40 },
      registration_no: { type: 'string', minLength: 1, maxLength: 20 },
      rc_url:          { type: ['string', 'null'], maxLength: 500 },
      parking_slot:    { type: ['string', 'null'], maxLength: 20 },
      unit_id:         { type: ['integer', 'string', 'null'] },
      society_id:      { type: ['integer', 'null'] },
      // Extended fields (migration 20260611000038)
      fuel_type:       { type: ['string', 'null'] },
      rfid_tag:        { type: ['string', 'null'], maxLength: 50 },
      sticker_number:  { type: ['string', 'null'], maxLength: 30 },
      notes:           { type: ['string', 'null'] },
      photo_url:       { type: ['string', 'null'], maxLength: 500 },
    }
  },
  response: {
    201: {
      type: 'object',
      additionalProperties: true,
      properties: {
        id:              { type: 'string', format: 'uuid' },
        resident_id:     { type: 'string', format: 'uuid' },
        unit_id:         { type: 'integer' },
        society_id:      { type: 'integer' },
        vehicle_type:    { type: 'string' },
        make:            { type: 'string', nullable: true },
        model:           { type: 'string', nullable: true },
        color:           { type: 'string', nullable: true },
        registration_no: { type: 'string' },
        parking_slot:    { type: 'string', nullable: true },
        is_active:       { type: 'boolean' },
        created_at:      { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postAddVehicle;
