'use strict';

const CustomError = require('../../../app/errorHandler/CustomError');

/**
 * Returns the active TENANT resident(s) occupying the unit belonging to a
 * given (inactive) owner. Used by the "Add Tenant User" flow to let an admin
 * create a login for an existing tenant already living in the unit, instead
 * of creating a brand-new tenant resident record.
 */
module.exports = function makeGetTenantsForOwner(fastify) {
  return async function getTenantsForOwner({ ownerId, user, logTrace } = {}) {
    const knex = await fastify.knex;

    const owner = await knex('residents')
      .select(
        knex.raw('resident_id::text AS resident_id'),
        'unit_id',
        'society_id',
        'resident_type'
      )
      .where(knex.raw('resident_id::text = ?', [ownerId]))
      .whereNull('deleted_at')
      .first();

    // Society scoping from the JWT, not a client-supplied param — an owner
    // belonging to another society 404s just like the getById RBAC fix does,
    // instead of leaking whether the id exists.
    const isSuperAdmin = user?.role === 'SUPER_ADMIN';
    if (!owner || owner.resident_type !== 'OWNER' || (!isSuperAdmin && owner.society_id !== user?.society_id)) {
      throw CustomError.create({ httpCode: 404, message: 'Owner not found', code: 'NOT_FOUND' });
    }

    if (!owner.unit_id) {
      return { success: true, data: [] };
    }

    const rows = await knex('residents as r')
      .leftJoin('units  as u', 'r.unit_id',  'u.unit_id')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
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
      .where('r.unit_id', owner.unit_id)
      .where('r.resident_type', 'TENANT')
      .where('r.is_active', true)
      .whereNull('r.deleted_at')
      .orderBy([
        { column: 'b.block_name', order: 'asc' },
        { column: 'u.unit_number', order: 'asc' },
        { column: 'r.full_name', order: 'asc' },
      ]);

    fastify.log.info({ ownerId, count: rows.length, logTrace }, 'getTenantsForOwner');

    return { success: true, data: rows };
  };
};
