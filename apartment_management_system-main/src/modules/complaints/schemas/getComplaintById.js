const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getComplaintById = {
  tags: ['COMPLAINTS'],
  summary: 'Get complaint by ID',
  description: 'Returns a single complaint with its media attachments.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  response: {
    200: {
      type: 'object',
      additionalProperties: true,
      properties: {
        id:               { type: 'string', format: 'uuid' },
        society_id:       { type: 'integer' },
        unit_id:          { type: 'integer' },
        raised_by:        { type: 'string' },
        cat_id:           { type: 'string' },
        ticket_number:    { type: 'string' },
        title:            { type: 'string' },
        description:      { type: 'string' },
        priority:         { type: 'string' },
        status:           { type: 'string' },
        assigned_to:      { type: 'string', nullable: true },
        assigned_at:      { type: 'string', nullable: true },
        resolved_at:      { type: 'string', nullable: true },
        resolution_notes: { type: 'string', nullable: true },
        resident_rating:  { type: 'integer', nullable: true },
        resident_feedback:{ type: 'string', nullable: true },
        sla_breach:       { type: 'boolean' },
        escalation_count: { type: 'integer' },
        is_active:        { type: 'boolean' },
        created_at:       { type: 'string' },
        updated_at:       { type: 'string' },
        media: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id:          { type: 'string', format: 'uuid' },
              media_type:  { type: 'string' },
              file_url:    { type: 'string' },
              uploaded_at: { type: 'string' }
            }
          }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getComplaintById;
