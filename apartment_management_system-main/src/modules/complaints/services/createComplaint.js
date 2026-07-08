const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');

function createComplaintService(fastify) {
  const { createComplaint, countComplaintsByYear, findCategoryById } = complaintsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create complaint service', logTrace });
    const knex = await fastify.knex;

    const { society_id, unit_id, raised_by, cat_id, title, description, priority = 'MEDIUM', complaint_type = 'USER', image_url } = body;

    const category = await findCategoryById.call(knex, { id: cat_id, logTrace });
    if (!category) {
      throw CustomError.create({
        httpCode: 404,
        message: 'Complaint category not found or inactive',
        code: 'NOT_FOUND'
      });
    }
    if (!category.is_active) {
      throw CustomError.create({
        httpCode: 400,
        message: 'Complaint category is inactive. Please select an active category.',
        code: 'BAD_REQUEST'
      });
    }

    const year = new Date().getFullYear();

    const result = await knex.transaction(async trx => {
      const countResult = await countComplaintsByYear.call(trx, { societyId: society_id, year, logTrace });
      const count = Number(countResult.total);
      const ticket_number = `CMP/${year}/${String(count + 1).padStart(4, '0')}`;

      return createComplaint.call(trx, {
        input: {
          society_id,
          unit_id,
          raised_by,
          cat_id,
          ticket_number,
          title,
          description,
          priority,
          complaint_type,
          status: 'OPEN',
          sla_hours: category.sla_hours || 48,
          image_url: image_url ?? null
        },
        logTrace
      });
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint',
      entity_id: result.id,
      action: 'CREATE',
      old_state: null,
      new_state: result,
      user_id: raised_by || null,
      society_id: result.society_id,
      logTrace
    });

    return result;
  };
}

module.exports = createComplaintService;
