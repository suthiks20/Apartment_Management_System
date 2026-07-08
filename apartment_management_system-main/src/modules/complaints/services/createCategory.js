const complaintsRepo = require('../repository/complaints');
const CustomError = require('../../../app/errorHandler/CustomError');

function createCategoryService(fastify) {
  const { createCategory, findAllCategories } = complaintsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create complaint category service', logTrace });
    const knex = await fastify.knex;

    const { society_id, category_name, sla_hours = 48, escalation_hours = 72 } = body;

    if (escalation_hours <= sla_hours) {
      throw CustomError.create({
        httpCode: 422,
        message: 'escalation_hours must be greater than sla_hours',
        code: 'UNPROCESSABLE_ENTITY'
      });
    }

    const existing = await findAllCategories.call(knex, { societyId: society_id, logTrace });
    const duplicate = existing.find(
      c => c.category_name.toLowerCase() === category_name.toLowerCase()
    );
    if (duplicate) {
      throw CustomError.create({
        httpCode: 409,
        message: 'A complaint category with this name already exists in this society',
        code: 'CONFLICT'
      });
    }

    const result = await createCategory.call(knex, {
      input: { society_id, category_name, sla_hours, escalation_hours },
      logTrace
    });

    fastify.log.info({
      message: 'AUDIT_EVENT',
      entity: 'complaint_category',
      entity_id: result.id,
      action: 'CREATE',
      old_state: null,
      new_state: result,
      user_id: null,
      society_id: result.society_id,
      logTrace
    });

    return result;
  };
}

module.exports = createCategoryService;
