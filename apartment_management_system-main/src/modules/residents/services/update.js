const CustomError = require('../../../app/errorHandler/CustomError');
const residentsRepo = require('../repository/residents');

function updateResidentsService(fastify) {

  const {
    findByIdWithJoins,
    updateById,
  } = residentsRepo(fastify);

  return async ({ params, body, logTrace }) => {

    fastify.log.info({
      message: 'update residents service',
      logTrace,
    });

    const { id } = params;

    const knex = await fastify.knex;

    const existing = await findByIdWithJoins.call(knex, {
      id,
      logTrace,
    });

    if (!existing) {
      throw CustomError.create({
        httpCode: 404,
        message: 'Resident not found',
        code: 'NOT_FOUND',
      });
    }

    const {
      society_id,
      resident_id,
      created_at,
      updated_at,
      ...input
    } = body;

    return updateById.call(knex, {
      id,
      input,
      logTrace,
    });
  };
}

module.exports = updateResidentsService;