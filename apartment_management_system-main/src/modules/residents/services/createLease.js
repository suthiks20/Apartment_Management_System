const CustomError = require('../../../app/errorHandler/CustomError');
const { LEASE } = require('../commons/constants');

function createLeaseService(fastify) {

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: 'create lease service', logTrace });
    const knex = await fastify.knex;

    const { resident_id, lease_url } = body;

    // Normalize — frontend may send empty strings or string numbers
    const lease_start      = body.lease_start || null;
    const lease_end        = body.lease_end   || null;
    const rent_monthly     = body.rent_monthly     != null && body.rent_monthly     !== '' ? Number(body.rent_monthly)     : null;
    const security_deposit = body.security_deposit != null && body.security_deposit !== '' ? Number(body.security_deposit) : null;

    if (!lease_start) {
      throw CustomError.create({ httpCode: 400, message: 'lease_start is required', code: 'BAD_REQUEST' });
    }

    if (lease_end && new Date(lease_start) >= new Date(lease_end)) {
      throw CustomError.create({ httpCode: 422, message: 'lease_start must be before lease_end', code: 'UNPROCESSABLE_ENTITY' });
    }

    let tenant = await knex('residents')
      .where({ resident_id: resident_id })
      .whereNull('deleted_at')
      .first();

    if (!tenant) {
      tenant = await knex('residents')
        .where({ id: resident_id })
        .whereNull('deleted_at')
        .first();
    }

    if (!tenant || !tenant.is_active) {
      throw CustomError.create({ httpCode: 404, message: 'Tenant resident not found', code: 'NOT_FOUND' });
    }

    const { unit_id, society_id } = tenant;
    const tenantPk = tenant.resident_id ?? tenant.id;

    if (!unit_id) {
      throw CustomError.create({ httpCode: 422, message: 'Tenant has no unit assigned. Assign a unit before creating a lease.', code: 'UNPROCESSABLE_ENTITY' });
    }

    // Check for existing active lease on this unit
    const activeLease = await knex(LEASE.NAME)
      .where({ unit_id, status: 'ACTIVE', is_active: true })
      .whereNull('deleted_at')
      .first();

    if (activeLease) {
      throw CustomError.create({ httpCode: 409, message: 'An active lease already exists for this unit', code: 'CONFLICT' });
    }

    // Find the owner resident for this unit; don't filter by is_active (owner is marked inactive when renting out)
    const owner = await knex('residents')
      .where({ unit_id, resident_type: 'OWNER' })
      .whereNull('deleted_at')
      .orderBy('created_at', 'desc')
      .first();

    return knex.transaction(async trx => {
      const [lease] = await trx(LEASE.NAME).returning('*').insert({
        unit_id,
        society_id,
        owner_resident_id: owner ? (owner.resident_id ?? owner.id) : tenantPk,
        tenant_resident_id: tenantPk,
        lease_start,
        lease_end:        lease_end || null,
        monthly_rent:     rent_monthly != null ? rent_monthly : 0,
        security_deposit: security_deposit ?? null,
        agreement_url:    lease_url ?? null,
        status:           'ACTIVE',
      });

      await trx('residents')
        .where({ resident_id: tenantPk })
        .update({ resident_type: 'TENANT', is_active: true, status: 'ACTIVE', updated_at: trx.fn.now() });

      // Mark owner as INACTIVE (they are renting out the unit)
      if (owner) {
        await trx('residents')
          .where({ resident_id: owner.resident_id ?? owner.id })
          .update({ is_active: false, status: 'INACTIVE', updated_at: trx.fn.now() });
      }

      // Update unit occupancy to RENTED
      await trx('units')
        .where({ unit_id })
        .update({ occupancy_status: 'RENTED', updated_at: trx.fn.now() });

      return lease;
    });
  };
}

module.exports = createLeaseService;