const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');

function updateCategoryService(fastify) {
  const { findCategoryById, updateCategoryById } = complaintsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'update complaint category service', logTrace });
    const knex = await fastify.knex;

    const category = await findCategoryById.call(knex, { id: params.id, logTrace });
    if (!category) {
      throw CustomError.create({ httpCode: 404, message: 'Complaint category not found', code: 'NOT_FOUND' });
    }

    const sla_hours        = body.sla_hours        ?? category.sla_hours;
    const escalation_hours = body.escalation_hours ?? category.escalation_hours;

    if (escalation_hours <= sla_hours) {
      throw CustomError.create({
        httpCode: 422,
        message: 'escalation_hours must be greater than sla_hours',
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    // Update category and all related complaints in a transaction
    const result = await knex.transaction(async trx => {
      // Update the category
      const updatedCategory = await updateCategoryById.call(trx, { id: params.id, input: body, logTrace });

      // If sla_hours changed, update all complaints with this category to reflect new SLA
      if (body.sla_hours && body.sla_hours !== category.sla_hours) {
        await trx('complaints')
          .where({ cat_id: params.id })
          .update({ 
            sla_hours: body.sla_hours,
            updated_at: new Date().toISOString()
          });

        fastify.log.info({
          message: 'Updated SLA hours for all complaints in category',
          category_id: params.id,
          old_sla_hours: category.sla_hours,
          new_sla_hours: body.sla_hours,
          logTrace
        });
      }

      return updatedCategory;
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint_category',
      entity_id: result.id,
      action: 'UPDATE',
      old_state: category,
      new_state: result,
      user_id: null,
      society_id: result.society_id,
      logTrace
    });

    return result;
  };
}

module.exports = updateCategoryService;
