const residentsRepo = require('../repository/residents');
const { CustomError } = require('../../../app/errorHandler');
const { recomputeUnitOccupancy } = require('../../commons/helpers');

function moveOutService(fastify) {
  const { findByIdWithJoins } = residentsRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: 'move out resident service', logTrace });
    const knex = await fastify.knex;

    const resident = await findByIdWithJoins.call(knex, { id, logTrace });
    if (!resident) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }
    if (!resident.is_active) {
      throw CustomError.create({ httpCode: 409, message: 'Resident already moved out', code: 'CONFLICT' });
    }

    const moveOutDate = body.move_out_date || new Date();

    return knex.transaction(async trx => {
      // 1. Mark resident as moved out with correct status enum
      await trx('residents')
        .where({ resident_id: id })
        .update({
          is_active: false,
          status: 'MOVED_OUT',
          move_out_date: moveOutDate,
          updated_at: trx.fn.now(),
        });

      // 2. Terminate active leases where this resident is the tenant
      await trx('lease_agreements')
        .where({ tenant_resident_id: id, is_active: true })
        .update({
          is_active: false,
          status: 'TERMINATED',
          updated_at: trx.fn.now(),
        });

      // 3. Release all parking assignments for this resident
      await trx('parking_assignments')
        .where({ resident_id: id, is_active: true })
        .update({ is_active: false, released_at: trx.fn.now() });

      // 6. Recompute unit occupancy
      if (resident.unit_id) {
        await recomputeUnitOccupancy(trx, resident.unit_id);
      }

      return { success: true, message: 'Resident moved out successfully' };
    });
  };
}

module.exports = moveOutService;
