'use strict';

// parking_slots actual columns (from DB):
//   id (uuid), slot_code, slot_type, is_active, created_at, updated_at,
//   parking_status, block_code (varchar), society_id (int),
//   block_id_int (int FK→blocks), unit_id_int (int FK→units),
//   vehicle_id (uuid), deleted_at

module.exports = async function parkingRoutes(fastify) {

  // ── GET /parking-slots ───────────────────────────────────────────────────────
  fastify.route({
    method: 'GET',
    url: '/parking-slots',
    schema: {
      tags: ['PARKING'],
      summary: 'List parking slots with optional filters',
      querystring: {
        type: 'object',
        properties: {
          society_id:     { type: 'integer' },
          block_id:       { type: 'integer' },
          unit_id:        { type: 'integer' },
          parking_status: { type: 'string' },
          slot_type:      { type: 'string' },
          search:         { type: 'string' },
          page:           { type: 'integer' },
          page_size:      { type: 'integer' },
        },
      },
    },
    handler: async (request, reply) => {
      try {
        const knex = await fastify.knex;
        const q = request.query || {};
        const societyId = q.society_id ? Number(q.society_id) : null;

        if (!societyId) {
          return reply.code(400).send({ success: false, message: 'society_id is required' });
        }

        const page     = Math.max(1, Number(q.page      || 1));
        const pageSize = Number(q.page_size || 99999);
        const offset   = (page - 1) * pageSize;

        // Use real column names: block_id_int, unit_id_int, block_code
        const base = knex('parking_slots as ps')
          .leftJoin('units as u', 'ps.unit_id_int', 'u.unit_id')
          .where('ps.is_active', true)
          .where('ps.society_id', societyId)
          .whereNull('ps.deleted_at');

        if (q.block_id)       base.where('ps.block_id_int',  Number(q.block_id));
        if (q.unit_id)        base.where('ps.unit_id_int',   Number(q.unit_id));
        if (q.parking_status) base.where('ps.parking_status', q.parking_status);
        if (q.slot_type)      base.where('ps.slot_type', q.slot_type);
        if (q.search) {
          const term = `%${q.search}%`;
          base.where(function () {
            this.whereILike('ps.slot_code', term).orWhereILike('ps.block_code', term);
          });
        }

        const [countRow, rows] = await Promise.all([
          base.clone().count('ps.id as total').first(),
          base.clone()
            .select(
              knex.raw('ps.id::text'),
              'ps.slot_code',
              'ps.slot_type',
              'ps.parking_status',
              'ps.society_id',
              knex.raw('ps.block_id_int  AS block_id'),
              knex.raw('ps.unit_id_int   AS unit_id'),
              'ps.is_active',
              'ps.created_at',
              'ps.updated_at',
              // block_code is stored directly — expose as both block_code and block_name
              'ps.block_code',
              knex.raw("COALESCE(ps.block_code, 'General') AS block_name"),
              'u.unit_number',
            )
            .orderBy('ps.block_code', 'asc')
            .orderBy('ps.slot_type',  'asc')
            .orderBy('ps.slot_code',  'asc')
            .limit(pageSize)
            .offset(offset),
        ]);

        return reply.code(200).send({
          success: true,
          data: rows,
          pagination: {
            page,
            page_size: pageSize,
            total: Number(countRow?.total ?? 0),
          },
        });
      } catch (err) {
        request.log.error({ err }, 'GET /parking-slots error');
        return reply.code(500).send({ success: false, message: err.message });
      }
    },
  });

  // ── POST /parking-slots ──────────────────────────────────────────────────────
  fastify.route({
    method: 'POST',
    url: '/parking-slots',
    schema: {
      tags: ['PARKING'],
      body: {
        type: 'object',
        required: ['society_id', 'slot_code', 'slot_type'],
        properties: {
          society_id:     { type: 'integer' },
          block_id:       { type: ['integer', 'null'] },
          unit_id:        { type: ['integer', 'null'] },
          slot_code:      { type: 'string', maxLength: 50 },
          slot_type:      { type: 'string' },
          parking_status: { type: 'string' },
        },
        additionalProperties: false,
      },
    },
    handler: async (request, reply) => {
      try {
        const knex = await fastify.knex;
        const { society_id, block_id, unit_id, slot_code, slot_type, parking_status } = request.body;

        const code = String(slot_code).trim().toUpperCase();
        if (!code) return reply.code(400).send({ success: false, message: 'slot_code is required' });

        const existing = await knex('parking_slots')
          .where({ society_id, slot_code: code })
          .whereNull('deleted_at')
          .first();
        if (existing) {
          return reply.code(409).send({ success: false, message: `Slot code "${code}" already exists for this society` });
        }

        // Resolve block_code from block_id_int if provided
        let block_code = null;
        if (block_id) {
          const block = await knex('blocks').where({ block_id }).first();
          block_code = block?.block_name ?? null;
        }

        const [slot] = await knex('parking_slots').returning('*').insert({
          society_id,
          block_id_int:   block_id  || null,
          unit_id_int:    unit_id   || null,
          block_code,
          slot_code:      code,
          slot_type:      slot_type  || 'CAR',
          parking_status: parking_status || 'AVAILABLE',
          is_active:      true,
          created_at:     knex.fn.now(),
          updated_at:     knex.fn.now(),
        });

        return reply.code(201).send({ success: true, data: slot });
      } catch (err) {
        request.log.error({ err }, 'POST /parking-slots error');
        return reply.code(500).send({ success: false, message: err.message });
      }
    },
  });

  // ── PUT /parking-slots/:id ───────────────────────────────────────────────────
  fastify.route({
    method: 'PUT',
    url: '/parking-slots/:id',
    schema: {
      tags: ['PARKING'],
      params: { type: 'object', properties: { id: { type: 'string' } } },
      body: {
        type: 'object',
        additionalProperties: true,
        properties: {
          slot_code:      { type: 'string', maxLength: 50 },
          slot_type:      { type: 'string' },
          parking_status: { type: 'string' },
          block_id:       { type: ['integer', 'null'] },
          unit_id:        { type: ['integer', 'null'] },
        },
      },
    },
    handler: async (request, reply) => {
      try {
        const knex  = await fastify.knex;
        const { id } = request.params;

        const slot = await knex('parking_slots').where({ id }).whereNull('deleted_at').first();
        if (!slot) return reply.code(404).send({ success: false, message: 'Parking slot not found' });

        const updates = {};
        if (request.body.slot_code)      updates.slot_code      = String(request.body.slot_code).trim().toUpperCase();
        if (request.body.slot_type)      updates.slot_type      = request.body.slot_type;
        if (request.body.parking_status) updates.parking_status = request.body.parking_status;
        // Map block_id → block_id_int, unit_id → unit_id_int
        if (Object.prototype.hasOwnProperty.call(request.body, 'block_id')) {
          updates.block_id_int = request.body.block_id ?? null;
          if (updates.block_id_int) {
            const block = await knex('blocks').where({ block_id: updates.block_id_int }).first();
            updates.block_code = block?.block_name ?? null;
          }
        }
        if (Object.prototype.hasOwnProperty.call(request.body, 'unit_id')) {
          updates.unit_id_int = request.body.unit_id ?? null;
        }
        updates.updated_at = knex.fn.now();

        const [updated] = await knex('parking_slots').where({ id }).update(updates).returning('*');
        return reply.code(200).send({ success: true, data: updated });
      } catch (err) {
        request.log.error({ err }, 'PUT /parking-slots/:id error');
        return reply.code(500).send({ success: false, message: err.message });
      }
    },
  });

  // ── DELETE /parking-slots/:id ────────────────────────────────────────────────
  fastify.route({
    method: 'DELETE',
    url: '/parking-slots/:id',
    schema: {
      tags: ['PARKING'],
      params: { type: 'object', properties: { id: { type: 'string' } } },
    },
    handler: async (request, reply) => {
      try {
        const knex  = await fastify.knex;
        const { id } = request.params;

        const slot = await knex('parking_slots').where({ id }).whereNull('deleted_at').first();
        if (!slot) return reply.code(404).send({ success: false, message: 'Parking slot not found' });

        await knex('parking_slots').where({ id }).update({
          is_active:  false,
          deleted_at: knex.fn.now(),
          updated_at: knex.fn.now(),
        });

        return reply.code(200).send({ success: true, message: 'Parking slot deleted' });
      } catch (err) {
        request.log.error({ err }, 'DELETE /parking-slots/:id error');
        return reply.code(500).send({ success: false, message: err.message });
      }
    },
  });
};