const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postCreateComplaint = {
  tags: ['COMPLAINTS'],
  summary: 'Raise a new complaint',
  description: 'Creates a complaint for a unit. Generates ticket number automatically (CMP/YYYY/NNNN).',
  body: {
    type: 'object',
    required: ['society_id', 'unit_id', 'raised_by', 'cat_id', 'title', 'description'],
    additionalProperties: false,
    properties: {
      society_id:    { type: 'integer' },
      unit_id:       { type: 'integer' },
      raised_by:     { type: 'string', format: 'uuid' },
      cat_id:        { type: 'string', format: 'uuid' },
      title:         { type: 'string', minLength: 5, maxLength: 200 },
      description:   { type: 'string', minLength: 10 },
      priority:      { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'MEDIUM' },
      complaint_type:{ type: 'string', enum: ['USER', 'MANAGEMENT'], default: 'USER' },
      image_url:     { type: 'string', nullable: true }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id:             { type: 'string', format: 'uuid' },
        society_id:     { type: 'integer' },
        unit_id:        { type: 'integer' },
        raised_by:      { type: 'string' },
        cat_id:         { type: 'string' },
        ticket_number:  { type: 'string' },
        title:          { type: 'string' },
        description:    { type: 'string' },
        priority:       { type: 'string' },        complaint_type: { type: 'string' },        status:         { type: 'string' },
        sla_hours:      { type: 'integer' },
        sla_breach:     { type: 'boolean' },
        escalation_count: { type: 'integer' },
        is_active:      { type: 'boolean' },
        created_at:     { type: 'string' },
        updated_at:     { type: 'string' }
      }
    },
    ...errorSchemas
  }
};

module.exports = postCreateComplaint;
