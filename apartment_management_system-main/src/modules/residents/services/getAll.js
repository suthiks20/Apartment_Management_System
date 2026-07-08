'use strict';

module.exports = function makeGetAllResidents(fastify) {

  return async function getAllResidents(request) {

    const q = request.query || {};
    const user = request.user || null;

    // Self-service account (resident_id set on the JWT): force-scope to the caller's
    // own unit regardless of query params or whatever "residents.view" permission
    // their custom role has — never expose the full society directory.
    const selfScoped = Boolean(user?.resident_id);

    const societyId   = selfScoped ? null : (q.society_id   ? Number(q.society_id)   : null);
    const blockId     = selfScoped ? null : (q.block_id      ? Number(q.block_id)     : null);
    const unitId      = selfScoped ? user.unit_id : (q.unit_id ? Number(q.unit_id)    : null);
    const page        = Number(q.page      || 1);
    const pageSize    = Number(q.page_size  || 99999);
    const offset      = (page - 1) * pageSize;
    const resType     = selfScoped ? null : (q.resident_type || null);
    const isActiveRaw = selfScoped ? undefined : q.is_active;
    const search      = selfScoped ? null : (q.search || null);

    const knex = await fastify.knex;

    let dbQuery = knex('residents as r')
      .leftJoin('units     as u', 'r.unit_id',    'u.unit_id')
      .leftJoin('blocks    as b', 'u.block_id',   'b.block_id')
      .leftJoin('societies as s', 'r.society_id', 's.society_id')
      .select(
        knex.raw('r.resident_id::text AS id'),
        knex.raw('r.resident_id::text AS resident_id'),
        'r.full_name',
        'r.email',
        'r.mobile_primary',
        'r.mobile_secondary',
        'r.resident_type',
        'r.move_in_date',
        'r.move_out_date',
        'r.is_active',
        'r.member_count',
        'r.owner_resident_id',
        'r.society_id',
        'r.created_at',
        'r.updated_at',
        'u.unit_id',
        'u.unit_number',
        'u.unit_type',
        'u.floor_number',
        'b.block_id',
        'b.block_name',
        's.society_name'
      )
      .whereNull('r.deleted_at');

    if (societyId)                                          dbQuery = dbQuery.where('r.society_id',    societyId);
    if (blockId)                                           dbQuery = dbQuery.where('b.block_id',      blockId);
    if (unitId)                                            dbQuery = dbQuery.where('r.unit_id',       unitId);
    if (resType)                                           dbQuery = dbQuery.where('r.resident_type', resType);
    if (typeof isActiveRaw !== 'undefined' && isActiveRaw !== '') {
      dbQuery = dbQuery.where('r.is_active', isActiveRaw === 'true' || isActiveRaw === true);
    }
    if (search) {
      const term = `%${search}%`;
      dbQuery = dbQuery.where(function () {
        this.whereILike('r.full_name',       term)
            .orWhereILike('r.mobile_primary', term)
            .orWhereILike('u.unit_number',    term)
            .orWhereILike('b.block_name',     term);
      });
    }

    // Count query mirrors the same filters (no limit/offset)
    let countQuery = knex('residents as r')
      .leftJoin('units  as u', 'r.unit_id',  'u.unit_id')
      .leftJoin('blocks as b', 'u.block_id', 'b.block_id')
      .countDistinct('r.resident_id as total')
      .whereNull('r.deleted_at');

    if (societyId)  countQuery = countQuery.where('r.society_id',    societyId);
    if (blockId)    countQuery = countQuery.where('b.block_id',      blockId);
    if (unitId)     countQuery = countQuery.where('r.unit_id',       unitId);
    if (resType)    countQuery = countQuery.where('r.resident_type', resType);
    if (typeof isActiveRaw !== 'undefined' && isActiveRaw !== '') {
      countQuery = countQuery.where('r.is_active', isActiveRaw === 'true' || isActiveRaw === true);
    }
    if (search) {
      const term = `%${search}%`;
      countQuery = countQuery.where(function () {
        this.whereILike('r.full_name',       term)
            .orWhereILike('r.mobile_primary', term)
            .orWhereILike('u.unit_number',    term)
            .orWhereILike('b.block_name',     term);
      });
    }

    const [rows, countResult] = await Promise.all([
      dbQuery.orderBy('r.created_at', 'desc').limit(pageSize).offset(offset),
      countQuery.first(),
    ]);

    const total = Number(countResult?.total ?? rows.length);

    fastify.log.info({ societyId, total, page, pageSize }, 'GET RESIDENTS');

    return {
      success:    true,
      data:       rows,
      pagination: { page, page_size: pageSize, total },
    };
  };
};
