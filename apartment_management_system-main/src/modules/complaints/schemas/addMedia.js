const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const postAddMedia = {
  tags: ['COMPLAINTS'],
  summary: 'Attach media to a complaint',
  description: 'Attaches a photo or video to a complaint. Max 5 files per complaint. Provide a pre-signed GCS URL.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['media_type', 'file_url'],
    additionalProperties: false,
    properties: {
      media_type:   { type: 'string', enum: ['PHOTO', 'VIDEO'] },
      file_url:     { type: 'string', minLength: 10, maxLength: 500 },
      uploaded_by:  { type: 'string', format: 'uuid' },
      mime_type:    { type: 'string', enum: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'] }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        id:           { type: 'string', format: 'uuid' },
        complaint_id: { type: 'string', format: 'uuid' },
        media_type:   { type: 'string' },
        file_url:     { type: 'string' },
        uploaded_at:  { type: 'string' },
        uploaded_by:  { type: 'string', nullable: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = postAddMedia;
