const unitsRepo = require('../repository/units');
const CustomError = require('../../../app/errorHandler/CustomError');

function createBlockService(fastify) {
  const repo = unitsRepo(fastify);

  // TODO: Replace body.society_id with request.user.society_id after M11 Auth is built
  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create block service', logTrace });
    const knex = await fastify.knex;

    const society = await knex('societies')
      .where({ society_id: body.society_id, is_active: true })
      .first();
    if (!society) {
      throw CustomError.create({ httpCode: 404, message: 'Society not found', code: 'NOT_FOUND' });
    }

    return repo.createBlock.call(knex, { input: body, logTrace });
  };
}

module.exports = createBlockService;
