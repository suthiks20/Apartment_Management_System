const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');
const { COMPLAINTS } = require('../commons/constants');

function submitRatingService(fastify) {
  const { findComplaintById, updateComplaintById } = complaintsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'submit complaint rating service', logTrace });
    const knex = await fastify.knex;

    const complaint = await findComplaintById.call(knex, { id: params.id, logTrace });
    if (!complaint) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    if (complaint.status !== COMPLAINTS.STATUS.RESOLVED) {
      throw CustomError.create({
        httpCode: 422,
        message: 'Rating can only be submitted for RESOLVED complaints.',
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    if (complaint.resident_rating !== null) {
      throw CustomError.create({
        httpCode: 409,
        message: 'Rating has already been submitted for this complaint.',
        code: 'CONFLICT'
      });
    }

    const updated = await updateComplaintById.call(knex, {
      id: params.id,
      input: {
        [COMPLAINTS.COLUMNS.RESIDENT_RATING]:   body.resident_rating,
        [COMPLAINTS.COLUMNS.RESIDENT_FEEDBACK]: body.resident_feedback || null,
        [COMPLAINTS.COLUMNS.STATUS]:            COMPLAINTS.STATUS.CLOSED
      },
      logTrace
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint',
      entity_id: updated.id,
      action: 'RATING',
      old_state: complaint,
      new_state: updated,
      user_id: complaint.raised_by || null,
      society_id: updated.society_id,
      logTrace
    });

    return updated;
  };
}

module.exports = submitRatingService;
