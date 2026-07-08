const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');
const { COMPLAINTS, VALID_STATUS_TRANSITIONS } = require('../commons/constants');

function assignComplaintService(fastify) {
  const { findComplaintById, updateComplaintById } = complaintsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'assign complaint service', logTrace });
    const knex = await fastify.knex;

    const complaint = await findComplaintById.call(knex, { id: params.id, logTrace });
    if (!complaint) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint not found', code: 'NOT_FOUND' });
    }

    // Allow assignment/reassignment when status is OPEN, ASSIGNED, or IN_PROGRESS
    const allowedForAssignment = [
      COMPLAINTS.STATUS.OPEN,
      COMPLAINTS.STATUS.ASSIGNED,
      COMPLAINTS.STATUS.IN_PROGRESS,
    ];
    if (!allowedForAssignment.includes(complaint.status)) {
      throw CustomError.create({
        httpCode: 422,
        message: `Cannot reassign complaint with status "${complaint.status}". Reassignment is only allowed while the complaint is Open, Assigned, or In Progress.`,
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    // Verify staff member exists — staff table PK is 'id'
    const staff = await knex('staff').where({ id: body.assigned_to }).first();
    if (!staff) {
      throw CustomError.create({
        httpCode: 404,
        message: 'Staff member not found. Provide a valid staff id.',
        code: 'NOT_FOUND'
      });
    }

    // If already ASSIGNED or IN_PROGRESS, keep the current status — only swap the staff
    const keepCurrentStatus = [
      COMPLAINTS.STATUS.ASSIGNED,
      COMPLAINTS.STATUS.IN_PROGRESS,
    ].includes(complaint.status);

    const updated = await knex.transaction(async trx => {
      return updateComplaintById.call(trx, {
        id: params.id,
        input: {
          ...(keepCurrentStatus ? {} : { [COMPLAINTS.COLUMNS.STATUS]: COMPLAINTS.STATUS.ASSIGNED }),
          [COMPLAINTS.COLUMNS.ASSIGNED_TO]: body.assigned_to,
          [COMPLAINTS.COLUMNS.ASSIGNED_AT]: new Date().toISOString()
        },
        logTrace
      });
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint',
      entity_id: updated.id,
      action: 'ASSIGN',
      old_state: complaint,
      new_state: updated,
      user_id: null,
      society_id: updated.society_id,
      logTrace
    });

    return updated;
  };
}

module.exports = assignComplaintService;
