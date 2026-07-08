const CustomError = require('../../../app/errorHandler/CustomError');
const unitsRepo = require('../repository/units');

function updateUnitsService(fastify) {
  const { findByIdWithResidents: findById, updateById } = unitsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'update units service', logTrace });
    const { id } = params;
    const knex = await fastify.knex;
    const existing = await findById.call(knex, { id, logTrace });
    if (!existing) throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });
    const { society_id, ...input } = body;
    return updateById.call(knex, { id, input, logTrace });
  };
}

module.exports = updateUnitsService;
