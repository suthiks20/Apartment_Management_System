const CustomError = require('../../../app/errorHandler/CustomError');
const residentsRepo = require('../repository/residents');
const { recomputeUnitOccupancy } = require('../../commons/helpers');

function createResidentsService(fastify) {
  const { createOne, checkActiveByType } = residentsRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create residents service', logTrace });
    const knex = await fastify.knex;

    // Validate resident_type
    if (!['OWNER', 'TENANT', 'FAMILY'].includes(body.resident_type)) {
      throw CustomError.create({ httpCode: 400, message: 'resident_type must be OWNER, TENANT or FAMILY', code: 'BAD_REQUEST' });
    }

    // For TENANT: validate and resolve owner first so body.unit_id is correct before other checks
    if (body.resident_type === 'TENANT') {
      if (!body.owner_resident_id) {
        throw CustomError.create({ httpCode: 400, message: 'owner_resident_id is required for TENANT', code: 'BAD_REQUEST' });
      }
      const owner = await knex('residents')
        .where({ resident_id: body.owner_resident_id, resident_type: 'OWNER' })
        .whereNull('deleted_at')
        .first();
      if (!owner) {
        throw CustomError.create({ httpCode: 404, message: 'Owner not found', code: 'NOT_FOUND' });
      }
      // Always use the owner's unit so tenant is placed in the correct unit
      body.unit_id = owner.unit_id;
    }

    // Validate unit exists (skip for INACTIVE owners who may not have a unit yet)
    if (body.unit_id) {
      const unit = await knex('units').where({ unit_id: body.unit_id, is_active: true }).first();
      if (!unit) {
        throw CustomError.create({ httpCode: 404, message: 'Unit not found', code: 'NOT_FOUND' });
      }
    }

    // Conflict check: one active OWNER per unit (skip if no unit assigned)
    if (body.resident_type === 'OWNER' && body.unit_id) {
      const existing = await checkActiveByType.call(knex, { unit_id: body.unit_id, resident_type: 'OWNER', logTrace });
      if (existing) {
        throw CustomError.create({ httpCode: 409, message: 'This unit already has an active owner.', code: 'CONFLICT' });
      }
    }

    // Conflict check: one active TENANT per unit
    if (body.resident_type === 'TENANT') {
      const existing = await checkActiveByType.call(knex, { unit_id: body.unit_id, resident_type: 'TENANT', logTrace });
      if (existing) {
        throw CustomError.create({ httpCode: 409, message: 'This unit already has an active tenant.', code: 'CONFLICT' });
      }
    }

    // Strip any dropped fields that might sneak through, plus fields not on residents table
    const { id_proof_number, relationship, gender, date_of_birth,
            id_proof_type, mobile_secondary, profile_photo_url, fcm_token,
            occupancy_category, ...cleanBody } = body;

    // Default move_in_date to today if not provided (DB column is NOT NULL)
    if (!cleanBody.move_in_date) {
      cleanBody.move_in_date = new Date().toISOString().slice(0, 10);
    }

    const resident = await createOne.call(knex, { input: cleanBody, logTrace });

    // Recompute unit occupancy after creating resident (only when a unit is assigned)
    try {
      if (body.unit_id) await recomputeUnitOccupancy(knex, body.unit_id);
    } catch (err) {
      fastify.log.error({ err, logTrace }, 'Failed to recompute unit occupancy after resident create');
    }

    return resident;
  };
}

module.exports = createResidentsService;
