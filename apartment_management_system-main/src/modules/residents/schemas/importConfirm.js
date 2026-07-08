const postImportConfirm = {
  tags: ['RESIDENTS'],
  summary: 'Commit validated import rows into the database',
  body: {
    type: 'object',
    required: ['rows'],
    properties: {
      rows: {
        type: 'array',
        items: {
          type: 'object',
          required: ['full_name', 'mobile_primary', 'unit_id', 'resident_type', 'society_id'],
          additionalProperties: true,
          properties: {
            full_name:     { type: 'string' },
            mobile_primary:{ type: 'string' },
            email:         { type: 'string', nullable: true },
            unit_id:       { type: 'integer' },
            society_id:    { type: 'integer' },
            resident_type: { type: 'string', enum: ['OWNER', 'TENANT'] },
            move_in_date:  { type: 'string', nullable: true },
            move_out_date: { type: 'string', nullable: true },
            is_active:     { type: 'boolean', default: true }
          }
        }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        inserted: { type: 'integer' },
        message:  { type: 'string' }
      }
    }
  }
};

module.exports = postImportConfirm;
