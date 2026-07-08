const CustomError = require('../../../app/errorHandler/CustomError');
const unitsRepo = require('../repository/units');

function getUnitsByIdService(fastify) {
  const { findByIdWithResidents } = unitsRepo(fastify);

  return async ({ params, logTrace }) => {
    fastify.log.info({ message: 'get unit by id service', logTrace });
    const { id } = params;
    const knex = await fastify.knex;
    const record = await findByIdWithResidents.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });
    return record;
  };
}

module.exports = getUnitsByIdService;
