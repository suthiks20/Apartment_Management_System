'use strict';

// Cache schema introspection results to avoid per-request hasColumn() calls
let _schemaCache = null;
async function getSchemaCapabilities(knex) {
  if (_schemaCache) return _schemaCache;
  const [hasStatus, hasBlockId, hasUnitId, hasBlockIdInt, hasUnitIdInt] = await Promise.allSettled([
    knex.schema.hasColumn('parking_slots', 'parking_status'),
    knex.schema.hasColumn('parking_slots', 'block_id'),
    knex.schema.hasColumn('parking_slots', 'unit_id'),
    knex.schema.hasColumn('parking_slots', 'block_id_int'),
    knex.schema.hasColumn('parking_slots', 'unit_id_int'),
  ]);
  _schemaCache = {
    hasStatus:     hasStatus.status     === 'fulfilled' && hasStatus.value     === true,
    hasBlockId:    hasBlockId.status    === 'fulfilled' && hasBlockId.value    === true,
    hasUnitId:     hasUnitId.status     === 'fulfilled' && hasUnitId.value     === true,
    hasBlockIdInt: hasBlockIdInt.status === 'fulfilled' && hasBlockIdInt.value === true,
    hasUnitIdInt:  hasUnitIdInt.status  === 'fulfilled' && hasUnitIdInt.value  === true,
  };
  return _schemaCache;
}

function parkingHandler(fastify) {

  async function getSlots(request, reply) {
    const knex = fastify.knex;  // not a Promise — plain knex instance
    const { society_id, block_id, parking_status, page = 1, page_size = 99999 } = request.query;
    const societyId = society_id ? Number(society_id) : (request.user?.society_id ?? null);

    if (!societyId) {
      return reply.code(400).send({ success: false, message: 'society_id is required' });
    }

    const limit  = Math.max(1, Number(page_size) || 99999);
    const offset = (Math.max(1, Number(page) || 1) - 1) * limit;

    const { hasStatus, hasBlockId, hasUnitId, hasBlockIdInt, hasUnitIdInt } = await getSchemaCapabilities(knex);

    // Build base WITHOUT .select() so that base.clone().count() produces a clean
    // "SELECT count(*) …" query without mixing aggregate + non-aggregate columns.
    const base = knex('parking_slots as ps')
      .where('ps.society_id', societyId)
      .where('ps.is_active', true);

    if (parking_status && hasStatus) base.where('ps.parking_status', parking_status);

    // Clone base (society + status filters only) before adding joins.
    // Joins go on dataQuery only — never mutate base so the count clone stays clean.
    const dataQuery = base.clone();

    // parking_slots has no direct block_id column. Block info comes via:
    //   ps.unit_id → units.unit_id → units.block_id → blocks
    // Fall back to direct ps.block_id join only if that column ever appears.
    if (hasBlockId) {
      dataQuery.leftJoin('blocks as b', knex.raw('ps.block_id::text = b.block_id::text'));
      if (block_id) dataQuery.where('ps.block_id', Number(block_id));
    } else if (hasBlockIdInt) {
      dataQuery.leftJoin('blocks as b', 'ps.block_id_int', 'b.block_id');
      if (block_id) dataQuery.where('ps.block_id_int', Number(block_id));
    } else if (hasUnitId) {
      dataQuery
        .leftJoin('units as u', 'ps.unit_id', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id');
      if (block_id) dataQuery.where('u.block_id', Number(block_id));
    } else if (hasUnitIdInt) {
      dataQuery
        .leftJoin('units as u', 'ps.unit_id_int', 'u.unit_id')
        .leftJoin('blocks as b', 'u.block_id', 'b.block_id');
      if (block_id) dataQuery.where('u.block_id', Number(block_id));
    }

    const blockIdCol   = hasBlockId    ? 'ps.block_id'    :
                         hasBlockIdInt ? 'ps.block_id_int' :
                         hasUnitId     ? 'u.block_id'      :
                         hasUnitIdInt  ? 'u.block_id'      : null;
    const hasBlockJoin = hasBlockId || hasBlockIdInt || hasUnitId || hasUnitIdInt;

    const selectCols = [
      knex.raw('ps.id::text AS id'),
      'ps.slot_code',
      'ps.slot_type',
      hasStatus    ? 'ps.parking_status' : knex.raw("'AVAILABLE' AS parking_status"),
      'ps.is_active',
      'ps.society_id',
      'ps.created_at',
      hasBlockJoin ? knex.raw(`?? AS block_id`, [blockIdCol]) : knex.raw('NULL AS block_id'),
      hasBlockJoin ? 'b.block_name'                           : knex.raw("NULL AS block_name"),
    ];

    const [rows, countRow] = await Promise.all([
      dataQuery.clone().select(selectCols).orderBy('ps.slot_code').limit(limit).offset(offset),
      dataQuery.clone().count('* as total').first(),
    ]);

    return reply.code(200).send({
      success: true,
      data: rows,
      pagination: { page: Number(page), page_size: limit, total: Number(countRow?.total ?? 0) },
    });
  }

  async function createSlot(request, reply) {
    const knex = await fastify.knex;
    const body = request.body || {};
    const societyId = body.society_id ? Number(body.society_id) : (request.user?.society_id ?? null);

    if (!societyId || !body.slot_code || !body.slot_type) {
      return reply.code(400).send({ success: false, message: 'society_id, slot_code, slot_type are required' });
    }

    const existing = await knex('parking_slots')
      .where({ society_id: societyId, slot_code: body.slot_code, is_active: true })
      .first();
    if (existing) {
      return reply.code(409).send({ success: false, message: `Slot code ${body.slot_code} already exists in this society` });
    }

    const insertData = {
      society_id:     societyId,
      unit_id:        body.unit_id ? Number(body.unit_id) : null,
      slot_code:      body.slot_code.trim().toUpperCase(),
      slot_type:      body.slot_type.toUpperCase(),
      parking_status: body.parking_status || 'AVAILABLE',
      is_active:      true,
    };

    const [slot] = await knex('parking_slots')
      .insert(insertData)
      .returning('*');

    return reply.code(201).send({ success: true, data: slot });
  }

  async function updateSlot(request, reply) {
    const knex  = await fastify.knex;
    const { id } = request.params;
    const body  = request.body || {};

    const existing = await knex('parking_slots').where({ id, is_active: true }).first();
    if (!existing) return reply.code(404).send({ success: false, message: 'Parking slot not found' });

    const update = {};
    if (body.parking_status !== undefined) update.parking_status = body.parking_status;
    if (body.slot_type      !== undefined) update.slot_type       = body.slot_type;
    if (body.unit_id        !== undefined) update.unit_id         = body.unit_id  ? Number(body.unit_id)  : null;
    if (body.is_active      !== undefined) update.is_active       = body.is_active;
    update.updated_at = knex.fn.now();

    const [updated] = await knex('parking_slots').where({ id }).update(update).returning('*');
    return reply.code(200).send({ success: true, data: updated });
  }

  async function deleteSlot(request, reply) {
    const knex = await fastify.knex;
    const { id } = request.params;
    const existing = await knex('parking_slots').where({ id, is_active: true }).first();
    if (!existing) return reply.code(404).send({ success: false, message: 'Parking slot not found' });

    await knex('parking_slots').where({ id }).update({ is_active: false, updated_at: knex.fn.now() });
    return reply.code(200).send({ success: true, message: 'Parking slot deleted' });
  }

  async function getSlotDetail(request, reply) {
    const knex = fastify.knex;
    const { id } = request.params;
    let row;
    try {
      row = await knex('parking_slots as ps')
        .leftJoin('units as u', 'ps.unit_id_int', 'u.unit_id')
        .leftJoin('blocks as b', 'ps.block_id_int', 'b.block_id')
        .leftJoin('parking_assignments as pa', function () {
          this.on('pa.parking_slot_id', '=', 'ps.id').andOn(knex.raw('pa.is_active = true'));
        })
        .leftJoin('residents as r', 'r.resident_id', 'pa.resident_id')
        .leftJoin('vehicles as v', 'v.id', 'ps.vehicle_id')
        .select(
          knex.raw('ps.id::text AS id'),
          'ps.slot_code',
          'ps.slot_type',
          'ps.parking_status',
          'ps.society_id',
          'ps.block_id_int AS block_id',
          'b.block_name',
          'ps.unit_id_int AS unit_id',
          'u.unit_number',
          'r.full_name AS owner_name',
          'r.mobile_primary AS owner_mobile',
          'r.email AS owner_email',
          knex.raw('v.id::text AS vehicle_id'),
          'v.registration_no AS vehicle_number',
          'v.vehicle_type',
        )
        .where('ps.id', id)
        .where('ps.is_active', true)
        .first();
    } catch (err) {
      fastify.log.error({ msg: 'getSlotDetail query failed', id, error: err.message, sql: err.sql ?? null, detail: err.detail ?? null });
      return reply.code(500).send({ success: false, message: err.message });
    }
    if (!row) return reply.code(404).send({ success: false, message: 'Slot not found' });
    return reply.code(200).send({ success: true, data: row });
  }

  async function recomputeOccupancy(request, reply) {
    const knex = await fastify.knex;
    const societyId = request.body?.society_id ?? request.query?.society_id ?? null;
    const { recomputeUnitOccupancy } = require('../../commons/helpers');

    let q = knex('units').select('unit_id').where('is_active', true);
    if (societyId) q = q.where('society_id', Number(societyId));

    const units = await q;
    let count = 0;
    for (const u of units) {
      try {
        await recomputeUnitOccupancy(knex, u.unit_id);
        count++;
      } catch { /* skip individual failures */ }
    }

    return reply.code(200).send({ success: true, message: `Recomputed occupancy for ${count} units` });
  }

  return { getSlots, createSlot, updateSlot, deleteSlot, recomputeOccupancy, getSlotDetail };
}

module.exports = parkingHandler;
