const CustomError = require('../../../app/errorHandler/CustomError');
const unitsRepo = require('../repository/units');

function deleteUnitsService(fastify) {
  const { findByIdWithResidents: findById, deleteById } = unitsRepo(fastify);

  return async ({ params, logTrace }) => {
    fastify.log.info({ message: 'delete units service', logTrace });
    const { id } = params;
    const knex = await fastify.knex;
    const existing = await findById.call(knex, { id, logTrace });
    if (!existing) throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (existing.society_id) {
      await knex('societies').where({ society_id: existing.society_id }).decrement('total_units', 1);
    }
    return deleted;
  };
}

module.exports = deleteUnitsService;
