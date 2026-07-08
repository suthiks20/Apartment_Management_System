const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');

function getComplaintByIdService(fastify) {
  const { findComplaintById, findMediaByComplaintId } = complaintsRepo(fastify);

  return async ({ params, user, logTrace }) => {
    fastify.log.info({ message: 'get complaint by id service', logTrace });
    const knex = await fastify.knex;

    const complaint = await findComplaintById.call(knex, { id: params.id, logTrace });
    if (!complaint) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    // Bug fix: this endpoint had NO scoping at all — any authenticated user could
    // fetch any complaint by id (uuid PK, not secret), leaking other residents'
    // names/mobile numbers and even other societies' complaints.
    if (user && user.role !== 'SUPER_ADMIN' && complaint.society_id !== user.society_id) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    // RESIDENT OWNERSHIP CHECK — a resident may only view their own raised complaints.
    if (user?.resident_id && complaint.raised_by !== user.resident_id) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    const media = await findMediaByComplaintId.call(knex, { complaintId: params.id, logTrace });

    return { ...complaint, media };
  };
}

module.exports = getComplaintByIdService;
