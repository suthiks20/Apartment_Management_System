'use strict';

module.exports = function makeGetInactiveOwners(fastify) {
  return async function getInactiveOwners({ query: request, user, logTrace } = {}) {
    const q = request || {};

    // Society scoping comes from the caller's JWT, not the client-supplied query
    // param — mirrors the RBAC fix already applied in residents/services/getById.js.
    // SUPER_ADMIN may still target an arbitrary society via ?society_id.
    const isSuperAdmin = user?.role === 'SUPER_ADMIN';
    const societyId = isSuperAdmin
      ? (q.society_id ? Number(q.society_id) : null)
      : (user?.society_id ?? null);

    const occupied = q.occupied === 'true' || q.occupied === true;

    const knex = await fastify.knex;

    // Subquery: unit_ids that already have an active tenant
    const activeTenantUnits = knex('residents')
      .select('unit_id')
      .where({ resident_type: 'TENANT', is_active: true })
      .whereNull('deleted_at')
      .whereNotNull('unit_id')
      .as('at');

    let dbQuery = knex('residents as r')
      .leftJoin('units  as u', 'r.unit_id',  'u.unit_id')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
      .leftJoin(activeTenantUnits, 'r.unit_id', 'at.unit_id')
      .select(
        knex.raw('r.resident_id::text AS resident_id'),
        'r.full_name',
        'r.email',
        'r.mobile_primary',
        'r.unit_id',
        'r.society_id',
        'r.is_active',
        'u.unit_number',
        'b.block_id',
        'b.block_name'
      )
      .whereNull('r.deleted_at')
      .where('r.resident_type', 'OWNER')
      .where(function () {
        this.where('r.is_active', false).orWhere('r.status', 'INACTIVE');
      });

    dbQuery = occupied
      ? dbQuery.whereNotNull('at.unit_id') // owners whose unit currently HAS an active tenant
      : dbQuery.whereNull('at.unit_id');   // default: exclude owners whose unit already has an active tenant

    if (societyId) dbQuery = dbQuery.where('r.society_id', societyId);

    const rows = await dbQuery
      .orderBy([
        { column: 'b.block_name', order: 'asc' },
        { column: 'u.unit_number', order: 'asc' },
        { column: 'r.full_name', order: 'asc' },
      ])
      .limit(500);

    fastify.log.info({ societyId, occupied, count: rows.length }, 'getInactiveOwners');

    return { success: true, data: rows };
  };
};
