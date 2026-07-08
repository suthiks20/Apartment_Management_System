const { logQuery } = require("../../../app/commons/helpers");
const { recomputeUnitOccupancy } = require('../../commons/helpers');
const { RESIDENT, LEASE } = require("../commons/constants");

function residentsRepo(fastify) {

  // ── CREATE ───────────────────────────────────────────────────────────────

  async function createOne({ input, logTrace }) {
    const knex = this;
    const query = knex(RESIDENT.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Resident", logTrace });
    const response = await query;
    return response[0];
  }

  // ── FIND ALL ─────────────────────────────────────────────────────────────

  async function findAllWithJoins({ filters = {}, limit = 100, offset = 0, logTrace }) {
    const knex = this;

    const query = knex("residents as r")
      .leftJoin("units as u",    "r.unit_id",   "u.unit_id")
      .leftJoin("blocks as b",   "u.block_id",  "b.block_id")
      .leftJoin("societies as s","r.society_id","s.society_id")
      .select(
        knex.raw('r.resident_id::text AS id'),
        knex.raw('r.resident_id::text AS resident_id'),
        "r.full_name",
        "r.mobile_primary",
        "r.email",
        "r.resident_type",
        "r.move_in_date",
        "r.move_out_date",
        "r.is_active",
        "r.society_id",
        "r.unit_id",
        "r.owner_resident_id",
        "r.created_at",
        "r.updated_at",
        "u.unit_number",
        "u.unit_type",
        "b.block_id",
        "b.block_name",
        "s.society_name"
      )
      .whereNull("r.deleted_at");

    if (filters.society_id)  query.where("r.society_id",   filters.society_id);
    if (filters.unit_id)     query.where("r.unit_id",      filters.unit_id);
    if (filters.block_id)    query.where("b.block_id",     filters.block_id);
    if (filters.resident_type) query.where("r.resident_type", filters.resident_type);
    if (typeof filters.is_active !== 'undefined') query.where("r.is_active", filters.is_active);

    if (filters.search) {
      const term = `%${filters.search}%`;
      query.where(function () {
        this.whereILike("r.full_name",      term)
          .orWhereILike("r.email",          term)
          .orWhereILike("r.mobile_primary", term)
          .orWhereILike("u.unit_number",    term);
      });
    }

    query.orderBy("r.created_at", "desc").limit(limit).offset(offset);

    logQuery({ logger: fastify.log, query, context: "Find All Residents", logTrace });
    return await query;
  }

  // ── COUNT ─────────────────────────────────────────────────────────────────

  async function countWithFilters({ filters = {}, logTrace }) {
    const knex = this;

    const query = knex("residents as r")
      .leftJoin("units as u",  "r.unit_id",  "u.unit_id")
      .leftJoin("blocks as b", "u.block_id", "b.block_id")
      .count("r.resident_id as total")
      .whereNull("r.deleted_at");

    if (filters.society_id)  query.where("r.society_id",   filters.society_id);
    if (filters.unit_id)     query.where("r.unit_id",      filters.unit_id);
    if (filters.block_id)    query.where("b.block_id",     filters.block_id);
    if (filters.resident_type) query.where("r.resident_type", filters.resident_type);
    if (typeof filters.is_active !== 'undefined') query.where("r.is_active", filters.is_active);

    if (filters.search) {
      const term = `%${filters.search}%`;
      query.where(function () {
        this.whereILike("r.full_name",      term)
          .orWhereILike("r.email",          term)
          .orWhereILike("r.mobile_primary", term)
          .orWhereILike("u.unit_number",    term);
      });
    }

    logQuery({ logger: fastify.log, query, context: "Count Residents", logTrace });
    const result = await query.first();
    return Number(result?.total ?? 0);
  }

  // ── FIND BY ID ───────────────────────────────────────────────────────────

  async function findByIdWithJoins({ id, logTrace }) {
    const knex = this;

    const query = knex("residents as r")
      .leftJoin("units as u",           "r.unit_id",          "u.unit_id")
      .leftJoin("blocks as b",          "u.block_id",         "b.block_id")
      .leftJoin("societies as s",       "r.society_id",       "s.society_id")
      .leftJoin("lease_agreements as la","la.tenant_resident_id","r.resident_id")
      .select(
        knex.raw('r.resident_id::text AS id'),
        "r.full_name",
        "r.mobile_primary",
        "r.mobile_secondary",
        "r.email",
        "r.resident_type",
        "r.move_in_date",
        "r.move_out_date",
        "r.is_active",
        "r.society_id",
        "r.unit_id",
        "r.owner_resident_id",
        "r.member_count",
        "r.created_at",
        "r.updated_at",
        "u.unit_number",
        "u.unit_type",
        "b.block_id",
        "b.block_name",
        "s.society_name",
        "la.id as lease_id",
        "la.tenant_resident_id",
        "la.lease_start",
        "la.lease_end",
        "la.monthly_rent",
        "la.security_deposit",
        "la.status as lease_status"
      )
      .where("r.resident_id", id)
      .whereNull("r.deleted_at")
      .first();

    logQuery({ logger: fastify.log, query, context: "Find Resident By Id", logTrace });
    return query;
  }

  // ── VEHICLES ─────────────────────────────────────────────────────────────

  async function findAllVehicles({ filters = {}, logTrace }) {
    const knex = this;

    const page     = Math.max(parseInt(filters.page, 10) || 1, 1);
    const pageSize = Math.min(parseInt(filters.page_size, 10) || 50, 200);

    const query = knex("vehicles as v")
      .leftJoin("residents as r", "v.resident_id", "r.resident_id")
      .leftJoin("units as u",     "r.unit_id",     "u.unit_id")
      .leftJoin("blocks as b",    "u.block_id",    "b.block_id")
      .select(
        "v.id", "v.resident_id", "v.unit_id", "v.society_id",
        "v.vehicle_type", "v.make", "v.model", "v.color",
        "v.registration_no", "v.rc_url", "v.parking_slot", "v.is_active",
        "v.created_at",
        "r.full_name", "u.unit_number", "b.block_name"
      )
      .whereNull("v.deleted_at")
      .orderBy("v.created_at", "desc")
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    if (filters.society_id) query.where("v.society_id", filters.society_id);
    if (filters.unit_id) query.where("v.unit_id", filters.unit_id);
    if (filters.resident_id) query.where("v.resident_id", filters.resident_id);

    if (filters.search) {
      const term = `%${filters.search}%`;
      query.where(function () {
        this.whereILike("v.registration_no", term).orWhereILike("r.full_name", term);
      });
    }

    logQuery({ logger: fastify.log, query, context: "Find All Vehicles", logTrace });
    return await query;
  }

  // ── PETS ─────────────────────────────────────────────────────────────────

  async function findAllPets({ filters = {}, logTrace }) {
    const knex = this;

    const page     = Math.max(parseInt(filters.page, 10) || 1, 1);
    const pageSize = Math.min(parseInt(filters.page_size, 10) || 50, 200);

    const query = knex("pets as p")
      .leftJoin("residents as r", "p.resident_id", "r.resident_id")
      .leftJoin("units as u",     "r.unit_id",     "u.unit_id")
      .leftJoin("blocks as b",    "u.block_id",    "b.block_id")
      .select(
        "p.id", "p.resident_id", "p.unit_id", "p.society_id",
        "p.pet_name", "p.species", "p.breed",
        "p.vaccination_date", "p.vaccine_cert_url", "p.is_active",
        "p.created_at",
        "r.full_name", "u.unit_number", "b.block_name"
      )
      .whereNull("p.deleted_at")
      .orderBy("p.created_at", "desc")
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    if (filters.society_id) query.where("p.society_id", filters.society_id);
    if (filters.unit_id) query.where("p.unit_id", filters.unit_id);
    if (filters.resident_id) query.where("p.resident_id", filters.resident_id);

    if (filters.search) {
      const term = `%${filters.search}%`;
      query.where(function () {
        this.whereILike("p.pet_name", term).orWhereILike("r.full_name", term);
      });
    }

    logQuery({ logger: fastify.log, query, context: "Find All Pets", logTrace });
    return await query;
  }

  // ── MOVE OUT ──────────────────────────────────────────────────────────────

  async function moveOut({ id, move_out_date, logTrace }) {
    const knex = this;

    const query = knex("residents")
      .where({ resident_id: id })
      .update({
        is_active:     false,
        move_out_date: move_out_date || knex.fn.now(),
        updated_at:    knex.fn.now(),
      })
      .returning("*");

    logQuery({ logger: fastify.log, query, context: "Move Out Resident", logTrace });
    const response = await query;
    return response[0];
  }

  // ── VEHICLE HELPERS ───────────────────────────────────────────────────────

  async function findVehicleByRegistration({ registration_no, society_id, logTrace }) {
    const knex = this;
    const query = knex("vehicles")
      .where({ registration_no })
      .modify(qb => { if (society_id) qb.where({ society_id }); })
      .whereNull("deleted_at")
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Vehicle By Registration", logTrace });
    return query;
  }

  async function createVehicle({ input, logTrace }) {
    const knex = this;
    const query = knex("vehicles").returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Vehicle", logTrace });
    const response = await query;
    return response[0];
  }

  // ── PET HELPERS ───────────────────────────────────────────────────────────

  async function createPet({ input, logTrace }) {
    const knex = this;
    const query = knex("pets").returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Pet", logTrace });
    const response = await query;
    return response[0];
  }

  // ── UPDATE ───────────────────────────────────────────────────────────────

  async function updateById({ id, input, logTrace }) {
    const knex = this;

    const existing = await knex('residents').where({ resident_id: id }).first();

    const query = knex("residents")
      .where("resident_id", id)
      .update({ ...input, updated_at: knex.fn.now() })
      .returning("*");

    logQuery({ logger: fastify.log, query, context: "Update Resident", logTrace });

    const response = await query;
    const updated  = response[0];

    try {
      const unitChanged   = typeof input.unit_id   !== 'undefined' && input.unit_id   !== existing?.unit_id;
      const activeChanged = typeof input.is_active !== 'undefined' && input.is_active !== existing?.is_active;
      if ((unitChanged || activeChanged) && existing) {
        if (existing.unit_id) await recomputeUnitOccupancy(knex, existing.unit_id);
        if (updated.unit_id && updated.unit_id !== existing.unit_id) {
          await recomputeUnitOccupancy(knex, updated.unit_id);
        }
      }
    } catch (err) {
      fastify.log.error({ err, logTrace }, 'recomputeUnitOccupancy failed after resident update');
    }

    return updated;
  }

  // ── DELETE ───────────────────────────────────────────────────────────────

  async function softDeleteById({ id, logTrace }) {
    const knex = this;
    const query = knex(RESIDENT.NAME)
      .where({ resident_id: id })
      .update({ is_active: false, deleted_at: knex.fn.now(), updated_at: knex.fn.now() })
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Soft Delete Resident", logTrace });
    const response = await query;
    return response[0];
  }


  async function softDeleteVehiclesByResident({
    resident_id,
    logTrace,
  }) {
    const knex = this;

    const query = knex('vehicles')
      .where({ resident_id })
      .whereNull('deleted_at')
      .update({
        deleted_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      });

    logQuery({
      logger: fastify.log,
      query,
      context: 'Soft Delete Resident Vehicles',
      logTrace,
    });

    return await query;
  }

  async function softDeletePetsByResident({
    resident_id,
    logTrace,
  }) {
    const knex = this;

    const query = knex('pets')
      .where({ resident_id })
      .whereNull('deleted_at')
      .update({
        deleted_at: knex.fn.now(),
        updated_at: knex.fn.now(),
      });

    logQuery({
      logger: fastify.log,
      query,
      context: 'Soft Delete Resident Pets',
      logTrace,
    });

    return await query;
  }

  // ── CHECK ACTIVE TYPE ────────────────────────────────────────────────────

  async function checkActiveByType({ unit_id, resident_type, logTrace }) {
    const knex = this;
    const query = knex(RESIDENT.NAME)
      .where({ unit_id, resident_type, is_active: true })
      .whereNull("deleted_at")
      .first();
    logQuery({ logger: fastify.log, query, context: "Check Active Resident By Type", logTrace });
    return query;
  }

  // ── SUMMARY ──────────────────────────────────────────────────────────────

  async function getResidentSummary({ society_id, logTrace }) {
    const knex = this;
    const query = knex(RESIDENT.NAME)
      .where({ society_id })
      .whereNull("deleted_at")
      .select(
        knex.raw("COUNT(*) FILTER (WHERE is_active = true) AS total_active"),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'OWNER' AND is_active = true) AS total_owners"),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'TENANT' AND is_active = true) AS total_tenants")
      )
      .first();
    logQuery({ logger: fastify.log, query, context: "Get Resident Summary", logTrace });
    return query;
  }

  // ── DASHBOARD ────────────────────────────────────────────────────────────

  async function getDashboardStats({ society_id, logTrace }) {
    const knex = this;
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const query = knex(RESIDENT.NAME)
      .where({ society_id })
      .whereNull("deleted_at")
      .select(
        knex.raw("COUNT(*) as total_residents"),
        knex.raw("COUNT(*) FILTER (WHERE is_active = true) as active_residents"),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'OWNER') as total_owners"),
        knex.raw("COUNT(*) FILTER (WHERE resident_type = 'TENANT') as total_tenants"),
        knex.raw("COALESCE(SUM(member_count) FILTER (WHERE is_active = true), 0) as total_members"),
        knex.raw("COUNT(*) FILTER (WHERE move_in_date >= ?) as move_ins_this_month",  [firstOfMonth]),
        knex.raw("COUNT(*) FILTER (WHERE move_out_date >= ?) as move_outs_this_month",[firstOfMonth])
      )
      .first();
    logQuery({ logger: fastify.log, query, context: "Get Dashboard Stats", logTrace });
    return query;
  }

  // ── LEASES ───────────────────────────────────────────────────────────────

  async function findActiveLease({ unit_id, logTrace }) {
    const knex = this;
    const query = knex("lease_agreements")
      .where({ unit_id, status: "ACTIVE", is_active: true })
      .whereNull("deleted_at")
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Active Lease", logTrace });
    return query;
  }

  async function getAllLeases({ filters = {}, limit = 50, offset = 0, logTrace }) {
    const knex = this;

    // NUMERIC columns from pg driver come back as strings; cast to FLOAT so
    // Fastify's fast-json-stringify receives a JS number for type:'number' fields.
    // rent_amount is an alias column added in later migrations; fall back to monthly_rent if absent.
    const rentExpr = 'CAST(COALESCE(la.monthly_rent, la.rent_amount, 0) AS DOUBLE PRECISION)';

    const statusFilter = (filters.status && filters.status !== 'ACTIVE') ? filters.status : 'ACTIVE';

    const query = knex("lease_agreements as la")
      .leftJoin("residents as t",  "t.resident_id",  "la.tenant_resident_id")
      .leftJoin("residents as o",  "o.resident_id",  "la.owner_resident_id")
      .leftJoin("units as u",      "u.unit_id",       "la.unit_id")
      .leftJoin("blocks as b",     "b.block_id",      "u.block_id")
      .select(
        knex.raw('la.id::text                          AS id'),
        knex.raw('la.id::text                          AS lease_id'),
        knex.raw('la.tenant_resident_id::text          AS tenant_resident_id'),
        knex.raw('la.owner_resident_id::text           AS owner_resident_id'),
        "la.unit_id",
        "la.society_id",
        "la.lease_start",
        "la.lease_end",
        knex.raw(`${rentExpr}                          AS monthly_rent`),
        knex.raw(`${rentExpr}                          AS rent_amount`),
        knex.raw('CAST(la.security_deposit AS DOUBLE PRECISION) AS security_deposit'),
        "la.status AS lease_status",
        "la.status",
        "la.is_active",
        "la.created_at",
        knex.raw('t.full_name                          AS tenant_name'),
        knex.raw('t.full_name                          AS full_name'),
        knex.raw('t.mobile_primary                     AS mobile_primary'),
        knex.raw('t.email                              AS email'),
        knex.raw('o.full_name                          AS owner_name'),
        knex.raw('o.mobile_primary                     AS owner_mobile'),
        "u.unit_number",
        "u.unit_type",
        "b.block_name"
      )
      .where("la.is_active", true)
      .where("la.status", statusFilter)
      .whereNull("la.deleted_at")
      .orderBy("la.created_at", "desc")
      .limit(limit)
      .offset(offset);

    if (filters.society_id) query.where("la.society_id", filters.society_id);
    if (filters.unit_id) query.where("la.unit_id", filters.unit_id);

    if (filters.search) {
      const term = `%${filters.search}%`;
      query.where(function () {
        this.whereILike("t.full_name", term).orWhereILike("u.unit_number", term);
      });
    }

    logQuery({ logger: fastify.log, query, context: "Get All Leases", logTrace });
    return query;
  }

  return {
    createOne,
    findAllWithJoins,
    countWithFilters,
    findByIdWithJoins,
    findAllVehicles,
    findAllPets,
    findVehicleByRegistration,
    createVehicle,
    createPet,
    moveOut,
    updateById,
    softDeleteById,
    checkActiveByType,
    getResidentSummary,
    getDashboardStats,
    findActiveLease,
    getAllLeases,
  };
}

module.exports = residentsRepo;
