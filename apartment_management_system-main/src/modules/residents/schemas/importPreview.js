const postImportPreview = {
  tags: ['RESIDENTS'],
  summary: 'Preview CSV rows before import (validates unit lookup)',
  body: {
    type: 'object',
    required: ['rows'],
    properties: {
      society_id: { type: 'integer' },
      rows: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: true,
          properties: {
            full_name:     { type: 'string' },
            mobile:        { type: 'string' },
            email:         { type: 'string' },
            block_name:    { type: 'string' },
            unit_number:   { type: 'string' },
            floor_number:  { type: 'string' },
            resident_type: { type: 'string' },
            move_in_date:  { type: 'string' },
            move_out_date: { type: 'string' },
            is_active:     { type: 'string' }
          }
        }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        total:   { type: 'integer' },
        valid:   { type: 'array', items: { type: 'object', additionalProperties: true } },
        invalid: { type: 'array', items: { type: 'object', additionalProperties: true } }
      }
    }
  }
};

module.exports = postImportPreview;
