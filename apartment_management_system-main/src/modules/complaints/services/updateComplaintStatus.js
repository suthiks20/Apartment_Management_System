const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');
const { COMPLAINTS, VALID_STATUS_TRANSITIONS } = require('../commons/constants');

function updateComplaintStatusService(fastify) {
  const { findComplaintById, findCategoryById, updateComplaintById } = complaintsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'update complaint status service', logTrace });
    const knex = await fastify.knex;

    const { status: newStatus, resolution_notes } = body;

    const complaint = await findComplaintById.call(knex, { id: params.id, logTrace });
    if (!complaint) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    const validNext = VALID_STATUS_TRANSITIONS[complaint.status] || [];
    if (!validNext.includes(newStatus)) {
      throw CustomError.create({
        httpCode: 422,
        message: `Invalid status transition: "${complaint.status}" → "${newStatus}". Allowed next: ${validNext.join(', ') || 'none'}.`,
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    const updateInput = { [COMPLAINTS.COLUMNS.STATUS]: newStatus };

    if (newStatus === COMPLAINTS.STATUS.RESOLVED) {
      if (!resolution_notes || resolution_notes.trim().length < 10) {
        throw CustomError.create({
          httpCode: 422,
          message: 'Resolution notes are required to mark a complaint as resolved (min 10 characters).',
          code: 'UNPROCESSABLE_ENTITY'
        });
      }

      const resolvedAt = new Date();
      updateInput[COMPLAINTS.COLUMNS.RESOLVED_AT]      = resolvedAt.toISOString();
      updateInput[COMPLAINTS.COLUMNS.RESOLUTION_NOTES] = resolution_notes.trim();

      // SLA breach check: resolved_at > (created_at + sla_hours)
      // Use the SLA hours stored in the complaint record (from time of creation)
      const slaHours = Number(complaint.sla_hours) || 48;
      const slaDeadline = new Date(complaint.created_at);
      slaDeadline.setHours(slaDeadline.getHours() + slaHours);
      updateInput[COMPLAINTS.COLUMNS.SLA_BREACH] = resolvedAt > slaDeadline;
    }

    const updated = await knex.transaction(async trx => {
      return updateComplaintById.call(trx, { id: params.id, input: updateInput, logTrace });
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint',
      entity_id: updated.id,
      action: 'STATUS_CHANGE',
      old_state: complaint,
      new_state: updated,
      user_id: null,
      society_id: updated.society_id,
      logTrace
    });

    return updated;
  };
}

module.exports = updateComplaintStatusService;
