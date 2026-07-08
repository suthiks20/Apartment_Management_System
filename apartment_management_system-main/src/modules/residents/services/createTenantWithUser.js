const bcrypt = require('bcryptjs');
const CustomError = require('../../../app/errorHandler/CustomError');
const { recomputeUnitOccupancy } = require('../../commons/helpers');

/**
 * Atomically creates a TENANT resident record and a linked auth user in a single
 * DB transaction. On any failure the entire transaction rolls back, leaving the
 * DB in its pre-call state.
 *
 * Body fields:
 *   owner_resident_id  — UUID of the inactive owner whose unit will be used
 *   full_name          — tenant's display name
 *   email              — unique login email
 *   mobile             — mobile number
 *   password           — plain-text (hashed before insert)
 *   move_in_date       — ISO date string (defaults to today)
 *   society_id         — society the tenant belongs to
 *   role_id            — UUID of the role row to assign the new user to
 */
function createTenantWithUserService(fastify) {
  return async ({ body, callerId, logTrace }) => {
    fastify.log.info({ message: 'createTenantWithUser service', logTrace });
    const knex = await fastify.knex;

    const {
      owner_resident_id,
      full_name,
      email,
      mobile,
      password,
      move_in_date,
      society_id,
      role_id,
    } = body;

    // ── Validate required fields ─────────────────────────────────────────────
    if (!owner_resident_id) {
      throw CustomError.create({ httpCode: 400, message: 'owner_resident_id is required', code: 'BAD_REQUEST' });
    }
    if (!email || !password || !full_name || !mobile) {
      throw CustomError.create({ httpCode: 400, message: 'full_name, email, mobile and password are required', code: 'BAD_REQUEST' });
    }
    if (!role_id) {
      throw CustomError.create({ httpCode: 400, message: 'role_id is required', code: 'BAD_REQUEST' });
    }

    // ── Verify owner is inactive (available to rent) ─────────────────────────
    const owner = await knex('residents')
      .where({ resident_id: owner_resident_id, resident_type: 'OWNER' })
      .whereNull('deleted_at')
      .first();

    if (!owner) {
      throw CustomError.create({ httpCode: 404, message: 'Owner not found', code: 'NOT_FOUND' });
    }
    if (owner.is_active !== false && owner.status !== 'INACTIVE') {
      throw CustomError.create({ httpCode: 422, message: 'Selected owner is currently occupying their unit and is not available to rent', code: 'UNPROCESSABLE_ENTITY' });
    }

    const unit_id = owner.unit_id;
    const effectiveSocietyId = society_id || owner.society_id;

    // ── Guard: no existing active tenant on this unit ────────────────────────
    const existingTenant = await knex('residents')
      .where({ unit_id, resident_type: 'TENANT', is_active: true })
      .whereNull('deleted_at')
      .first();

    if (existingTenant) {
      throw CustomError.create({ httpCode: 409, message: 'This unit already has an active tenant', code: 'CONFLICT' });
    }

    // ── Guard: email must not already be registered ───────────────────────────
    const existingUser = await knex('users').where({ email }).whereNull('deleted_at').first();
    if (existingUser) {
      throw CustomError.create({ httpCode: 409, message: 'Email already registered', code: 'CONFLICT' });
    }

    // ── Fetch role to get name + permissions ─────────────────────────────────
    const role = await knex('roles').where({ id: role_id }).first();
    if (!role) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const permissions = typeof role.permissions === 'string'
      ? JSON.parse(role.permissions)
      : (role.permissions || []);

    const effectiveMoveInDate = move_in_date || new Date().toISOString().slice(0, 10);

    // ── Atomic transaction: create resident then user, link them ─────────────
    const result = await knex.transaction(async trx => {
      // 1. Insert TENANT resident
      const [newResident] = await trx('residents')
        .returning('*')
        .insert({
          society_id: effectiveSocietyId,
          unit_id,
          full_name,
          mobile_primary: mobile,
          email,
          resident_type: 'TENANT',
          owner_resident_id,
          move_in_date: effectiveMoveInDate,
          is_active: true,
          status: 'ACTIVE',
          created_by: callerId || null,
        });

      const newResidentId = newResident.resident_id ?? newResident.id;

      // 2. Insert auth user linked to the new resident
      const [newUser] = await trx('users')
        .returning([
          'id', 'full_name', 'email', 'mobile', 'role', 'role_id',
          'society_id', 'resident_id', 'is_active', 'created_at',
        ])
        .insert({
          full_name,
          email,
          mobile: mobile || '0000000000',
          password_hash,
          role: role.name,
          role_id,
          permissions: JSON.stringify(permissions),
          society_id: effectiveSocietyId,
          resident_id: newResidentId,
          is_active: true,
          created_by: callerId || null,
        });

      return { resident: newResident, user: newUser };
    });

    // ── Recompute unit occupancy outside the transaction (non-fatal) ─────────
    try {
      await recomputeUnitOccupancy(knex, unit_id);
    } catch (err) {
      fastify.log.error({ err, logTrace }, 'Failed to recompute unit occupancy after createTenantWithUser');
    }

    return result;
  };
}

module.exports = createTenantWithUserService;
