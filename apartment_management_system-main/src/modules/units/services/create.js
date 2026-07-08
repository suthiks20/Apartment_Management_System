const CustomError = require('../../../app/errorHandler/CustomError');
const unitsRepo = require('../repository/units');

function createUnitsService(fastify) {
  const { createOne, findBlockById } = unitsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create units service', logTrace });
    const knex = await fastify.knex;

    if (body.block_id) {
      const block = await findBlockById.call(knex, { id: body.block_id, logTrace });
      if (!block || block.society_id !== body.society_id) {
        throw CustomError.create({ httpCode: 404, message: 'Block not found', code: 'NOT_FOUND' });
      }
    }

    // Prevent duplicate unit_number within the same society
    const existing = await knex('units')
      .where({ society_id: body.society_id, unit_number: body.unit_number })
      .whereNull('deleted_at')
      .first();
    if (existing) {
      throw CustomError.create({
        httpCode: 409,
        message: `Unit number ${body.unit_number} already exists in this society`,
        code: 'CONFLICT',
      });
    }

    const unit = await createOne.call(knex, { input: body, logTrace });
    await knex('societies').where({ society_id: body.society_id }).increment('total_units', 1);
    return unit;
  };
}

module.exports = createUnitsService;
