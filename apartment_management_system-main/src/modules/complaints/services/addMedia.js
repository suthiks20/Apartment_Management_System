const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');
const { MAX_MEDIA_PER_COMPLAINT } = require('../commons/constants');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'];

function addMediaService(fastify) {
  const { findComplaintById, countMediaByComplaintId, createMedia } = complaintsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'add complaint media service', logTrace });
    const knex = await fastify.knex;

    const complaint = await findComplaintById.call(knex, { id: params.id, logTrace });
    if (!complaint) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    const countResult = await countMediaByComplaintId.call(knex, { complaintId: params.id, logTrace });
    const currentCount = Number(countResult?.total || 0);
    if (currentCount >= MAX_MEDIA_PER_COMPLAINT) {
      throw CustomError.create({
        httpCode: 422,
        message: `Max ${MAX_MEDIA_PER_COMPLAINT} files per complaint. This complaint already has ${currentCount}.`,
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    if (body.mime_type && !ALLOWED_MIME_TYPES.includes(body.mime_type)) {
      throw CustomError.create({
        httpCode: 400,
        message: `Invalid file type "${body.mime_type}". Allowed types: image/jpeg, image/png, image/webp, video/mp4.`,
        code: 'BAD_REQUEST'
      });
    }

    if (body.mime_type && body.media_type === 'PHOTO' && body.mime_type.startsWith('video/')) {
      throw CustomError.create({
        httpCode: 400,
        message: 'media_type PHOTO does not match video mime_type. Use media_type VIDEO for video files.',
        code: 'BAD_REQUEST'
      });
    }

    if (body.mime_type && body.media_type === 'VIDEO' && body.mime_type.startsWith('image/')) {
      throw CustomError.create({
        httpCode: 400,
        message: 'media_type VIDEO does not match image mime_type. Use media_type PHOTO for image files.',
        code: 'BAD_REQUEST'
      });
    }

    const result = await createMedia.call(knex, {
      input: {
        complaint_id: params.id,
        media_type:   body.media_type,
        file_url:     body.file_url,
        uploaded_by:  body.uploaded_by || null
      },
      logTrace
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint_media',
      entity_id: result.id,
      action: 'CREATE',
      old_state: null,
      new_state: result,
      user_id: body.uploaded_by || null,
      society_id: complaint.society_id,
      logTrace
    });

    return result;
  };
}

module.exports = addMediaService;
