const CustomError = require('../../../app/errorHandler/CustomError');

/**
 * GET /dashboard/resident-view
 *
 * Returns a personalised dashboard payload for the logged-in owner or tenant.
 * Uses users.resident_id (set at account-creation time) to locate the resident record.
 *
 * view_type values:
 *   OWNER_ACTIVE      — owner is currently occupying their unit
 *   OWNER_RENTED_OUT  — owner has rented out; payload shows current tenant details
 *   TENANT            — user is a tenant; payload shows owner + lease info
 */
function residentViewHandler(fastify) {
  return async (request, reply) => {
    const knex = await fastify.knex;
    const userId = request.user.user_id;

    // ── Resolve resident_id from the users table ─────────────────────────────
    const userRow = await knex('users')
      .select('resident_id', 'email', 'mobile', 'society_id')
      .where({ id: userId })
      .whereNull('deleted_at')
      .first();

    let residentId = userRow?.resident_id;

    // Self-heal: migration 20260630000001_alter_users_add_resident_id.js added this
    // column with no backfill, so any account created before it ran has resident_id
    // NULL even though a matching residents row exists. Try a live email/mobile match
    // (scoped to the user's own society, same-society uniqueness only) and persist it,
    // rather than 404ing forever on every load. If no unique match is found, fall
    // through to the existing 404 — we do not guess when there's ambiguity.
    if (!residentId && userRow) {
      let candidates = await knex('residents')
        .select(knex.raw('resident_id::text as resident_id'))
        .where({ society_id: userRow.society_id })
        .whereRaw('LOWER(email) = LOWER(?)', [userRow.email])
        .whereNull('deleted_at');

      if (candidates.length !== 1 && userRow.mobile) {
        candidates = await knex('residents')
          .select(knex.raw('resident_id::text as resident_id'))
          .where({ society_id: userRow.society_id, mobile_primary: userRow.mobile })
          .whereNull('deleted_at');
      }

      if (candidates.length === 1) {
        residentId = candidates[0].resident_id;
        await knex('users').where({ id: userId }).update({ resident_id: residentId });
        fastify.log.info({ message: 'residentView: self-healed users.resident_id', userId, residentId });
      }
    }

    if (!residentId) {
      throw CustomError.create({
        httpCode: 404,
        message: 'No resident profile linked to this account',
        code: 'NOT_FOUND',
      });
    }

    // ── Fetch the resident with unit + block info ─────────────────────────────
    const resident = await knex('residents as r')
      .leftJoin('units as u',  'r.unit_id',  'u.unit_id')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
      .select(
        knex.raw('r.resident_id::text AS resident_id'),
        'r.full_name',
        'r.email',
        'r.mobile_primary',
        'r.move_in_date',
        'r.resident_type',
        'r.is_active',
        'r.status',
        'r.owner_resident_id',
        'r.unit_id',
        'r.society_id',
        'u.unit_number',
        'u.unit_type',
        'u.occupancy_status',
        'b.block_name',
      )
      .where(knex.raw('r.resident_id::text = ?', [residentId]))
      .whereNull('r.deleted_at')
      .first();

    if (!resident) {
      throw CustomError.create({
        httpCode: 404,
        message: 'Resident record not found',
        code: 'NOT_FOUND',
      });
    }

    const unitBlock = {
      unit_id:          resident.unit_id,
      unit_number:      resident.unit_number,
      unit_type:        resident.unit_type,
      block_name:       resident.block_name,
      occupancy_status: resident.occupancy_status,
    };

    // ── Fetch active lease for this unit (if any) ─────────────────────────────
    const lease = resident.unit_id
      ? await knex('lease_agreements')
          .select('id', 'lease_start', 'lease_end', 'monthly_rent', 'security_deposit', 'status')
          .where({ unit_id: resident.unit_id, status: 'ACTIVE', is_active: true })
          .whereNull('deleted_at')
          .orderBy('lease_start', 'desc')
          .first()
      : null;

    // ── Case 1: OWNER who is actively occupying ───────────────────────────────
    if (resident.resident_type === 'OWNER' && resident.is_active !== false && resident.status !== 'INACTIVE') {
      return reply.code(200).send({
        success: true,
        data: {
          view_type: 'OWNER_ACTIVE',
          resident: {
            resident_id:    resident.resident_id,
            full_name:      resident.full_name,
            email:          resident.email,
            mobile_primary: resident.mobile_primary,
            move_in_date:   resident.move_in_date,
            resident_type:  resident.resident_type,
            is_active:      resident.is_active,
          },
          unit:   unitBlock,
          lease:  null,
          tenant: null,
          owner:  null,
        },
      });
    }

    // ── Case 2: OWNER who has rented out — show the active tenant on their unit ─
    if (resident.resident_type === 'OWNER') {
      const tenant = resident.unit_id
        ? await knex('residents as t')
            .leftJoin('units as u',  't.unit_id',  'u.unit_id')
            .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
            .select(
              knex.raw('t.resident_id::text AS resident_id'),
              't.full_name',
              't.email',
              't.mobile_primary',
              't.move_in_date',
              't.is_active',
            )
            .where({ 't.unit_id': resident.unit_id, 't.resident_type': 'TENANT', 't.is_active': true })
            .whereNull('t.deleted_at')
            .first()
        : null;

      return reply.code(200).send({
        success: true,
        data: {
          view_type: 'OWNER_RENTED_OUT',
          resident: {
            resident_id:    resident.resident_id,
            full_name:      resident.full_name,
            email:          resident.email,
            mobile_primary: resident.mobile_primary,
            move_in_date:   resident.move_in_date,
            resident_type:  resident.resident_type,
            is_active:      resident.is_active,
          },
          unit:   unitBlock,
          lease,
          tenant: tenant ?? null,
          owner:  null,
        },
      });
    }

    // ── Case 3: TENANT — show their unit + owner + lease ─────────────────────
    const owner = resident.owner_resident_id
      ? await knex('residents')
          .select(
            knex.raw('resident_id::text AS resident_id'),
            'full_name',
            'email',
            'mobile_primary',
          )
          .where(knex.raw('resident_id::text = ?', [resident.owner_resident_id]))
          .whereNull('deleted_at')
          .first()
      : null;

    return reply.code(200).send({
      success: true,
      data: {
        view_type: 'TENANT',
        resident: {
          resident_id:    resident.resident_id,
          full_name:      resident.full_name,
          email:          resident.email,
          mobile_primary: resident.mobile_primary,
          move_in_date:   resident.move_in_date,
          resident_type:  resident.resident_type,
          is_active:      resident.is_active,
        },
        unit:   unitBlock,
        lease,
        tenant: null,
        owner:  owner ?? null,
      },
    });
  };
}

module.exports = residentViewHandler;
