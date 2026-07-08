'use strict';

module.exports = function makeGetParkingSlots(fastify) {
  return async function getParkingSlots(request) {
    const q = request.query || {};
    const societyId     = q.society_id     ? Number(q.society_id) : null;
    const parkingStatus = q.parking_status || 'AVAILABLE';
    const blockIdInt    = q.block_id       ? Number(q.block_id)   : null;
    const unitIdInt     = q.unit_id        ? Number(q.unit_id)    : null;

    if (!societyId) {
      return { success: false, message: 'society_id is required' };
    }

    const knex = await fastify.knex;

    // parking_slots uses block_id_int / unit_id_int (integer FKs)
    // block_code is a stored string column (no join needed for block name)
    // Join units only to get unit_number
    const query = knex('parking_slots as ps')
      .leftJoin('units as u', 'ps.unit_id_int', 'u.unit_id')
      .select(
        knex.raw('ps.id::text AS parking_slot_id'),
        'ps.slot_code',
        'ps.slot_type',
        'ps.parking_status',
        'ps.block_code',
        knex.raw('ps.block_id_int  AS block_id'),
        knex.raw('ps.unit_id_int   AS unit_id'),
        'u.unit_number',
        // expose block_code as block_name too so frontend code works unchanged
        knex.raw("COALESCE(ps.block_code, 'Unassigned') AS block_name"),
      )
      .where('ps.is_active', true)
      .where('ps.society_id', societyId)
      .whereNull('ps.deleted_at')
      .orderBy('ps.slot_type', 'asc')
      .orderBy('ps.slot_code', 'asc')
      .limit(1000);

    if (parkingStatus) query.where('ps.parking_status', parkingStatus);
    if (blockIdInt)    query.where('ps.block_id_int', blockIdInt);
    if (unitIdInt)     query.where('ps.unit_id_int',  unitIdInt);

    const rows = await query;
    fastify.log.info({ societyId, parkingStatus, unitIdInt, count: rows.length }, 'getParkingSlots');

    return { success: true, data: rows };
  };
};