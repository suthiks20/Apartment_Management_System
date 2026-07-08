const { logQuery } = require("../../../app/commons/helpers");
const {
  VISITORS,
  VISITOR_PASSES,
  VISITOR_INVITES,
  DELIVERY_ENTRIES,
  SOS_ALERTS
} = require("../commons/constants");

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

function visitorsRepo(fastify) {
  function normalizeVisitor(visitor) {
    if (!visitor) return visitor;
    return visitor.resident_id === NIL_UUID ? { ...visitor, resident_id: null } : visitor;
  }

  function normalizePaginatedVisitors(page) {
    if (!page || !Array.isArray(page.data)) return page;
    return { ...page, data: page.data.map(normalizeVisitor) };
  }
  // ─── VISITORS ────────────────────────────────────────────────────────────────

  async function createVisitor({ input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITORS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Visitor", logTrace });
    const [visitor] = await query;
    return normalizeVisitor(visitor);
  }

  async function findAllVisitors({ filters, page, pageSize, logTrace }) {
    const db = this;
    const {
      society_id, unit_id, block_id, status, visitor_type,
      date_from, date_to, visitor_name
    } = filters;

    const SAFE_COLUMNS = [
      `${VISITORS.NAME}.id`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.SOCIETY_ID}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.UNIT_ID}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.RESIDENT_ID}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.VISITOR_NAME}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.VISITOR_MOBILE}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.VISITOR_TYPE}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.PURPOSE}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.PRE_APPROVED}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.CHECK_IN_AT}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.CHECK_OUT_AT}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.GUARD_ID}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.VEHICLE_NUMBER}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.PHOTO_URL}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.ID_PROOF_TYPE}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.ID_PROOF_NUMBER}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.IS_BLACKLISTED}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.BLACKLIST_REASON}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.INVITE_ID}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.STATUS}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.IS_ACTIVE}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.CREATED_AT}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.UPDATED_AT}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.CREATED_BY}`,
      `${VISITORS.NAME}.${VISITORS.COLUMNS.UPDATED_BY}`,
      "units.unit_number"
    ];

    const query = db(VISITORS.NAME)
      .leftJoin("units", `${VISITORS.NAME}.${VISITORS.COLUMNS.UNIT_ID}`, "units.unit_id")
      .select(SAFE_COLUMNS)
      .where(`${VISITORS.NAME}.${VISITORS.COLUMNS.SOCIETY_ID}`, society_id)
      .whereNull(`${VISITORS.NAME}.${VISITORS.COLUMNS.DELETED_AT}`)
      .andWhere(`${VISITORS.NAME}.${VISITORS.COLUMNS.IS_ACTIVE}`, true)
      .orderBy(`${VISITORS.NAME}.${VISITORS.COLUMNS.CREATED_AT}`, "desc");

    if (unit_id !== undefined && unit_id !== "") query.andWhere(`${VISITORS.NAME}.${VISITORS.COLUMNS.UNIT_ID}`, unit_id);
    if (block_id !== undefined && block_id !== "") query.andWhere("units.block_id", block_id);
    if (status !== undefined && status !== "") query.andWhere(`${VISITORS.NAME}.${VISITORS.COLUMNS.STATUS}`, status);
    if (visitor_type !== undefined && visitor_type !== "") query.andWhere(`${VISITORS.NAME}.${VISITORS.COLUMNS.VISITOR_TYPE}`, visitor_type);
    if (visitor_name !== undefined && visitor_name !== "") query.andWhereILike(`${VISITORS.NAME}.${VISITORS.COLUMNS.VISITOR_NAME}`, `%${visitor_name}%`);
    // UTC date boundaries, matching the UTC dateStr the dashboard/clients send.
    if (date_from !== undefined && date_from !== "") query.andWhereRaw(`DATE(${VISITORS.NAME}.${VISITORS.COLUMNS.CREATED_AT} AT TIME ZONE 'UTC') >= ?`, [date_from]);
    if (date_to !== undefined && date_to !== "") query.andWhereRaw(`DATE(${VISITORS.NAME}.${VISITORS.COLUMNS.CREATED_AT} AT TIME ZONE 'UTC') <= ?`, [date_to]);

    logQuery({ logger: fastify.log, query, context: "Find All Visitors", logTrace });
    return query.paginate({ currentPage: page, pageSize }).then(normalizePaginatedVisitors);
  }

  async function findVisitorById({ id, society_id, logTrace, trx }) {
    const db = trx || this;
    let query = db(VISITORS.NAME)
      .select("*")
      .where({ id, [VISITORS.COLUMNS.SOCIETY_ID]: society_id })
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    if (trx) query = query.forUpdate();

    logQuery({ logger: fastify.log, query, context: "Find Visitor By Id", logTrace });
    const visitor = await query;
    return normalizeVisitor(visitor);
  }

  async function updateVisitorById({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITORS.NAME)
      .where({ id, [VISITORS.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Update Visitor By Id", logTrace });
    const [visitor] = await query;
    return normalizeVisitor(visitor);
  }

  async function checkIn({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITORS.NAME)
      .where({ id, [VISITORS.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Check In Visitor", logTrace });
    const [visitor] = await query;
    return normalizeVisitor(visitor);
  }

  async function checkOut({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITORS.NAME)
      .where({ id, [VISITORS.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Check Out Visitor", logTrace });
    const [visitor] = await query;
    return normalizeVisitor(visitor);
  }

  async function findVisitorByQrToken({ qr_token, logTrace }) {
    const db = this;
    const query = db(VISITORS.NAME)
      .select("*")
      .where({ [VISITORS.COLUMNS.QR_TOKEN]: qr_token })
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Visitor By QR Token", logTrace });
    const visitor = await query;
    return normalizeVisitor(visitor);
  }

  async function findVisitorByOtp({ otp, society_id, logTrace }) {
    const db = this;
    const query = db(VISITORS.NAME)
      .select("*")
      .where({ [VISITORS.COLUMNS.OTP]: otp, [VISITORS.COLUMNS.SOCIETY_ID]: society_id })
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Visitor By OTP", logTrace });
    const visitor = await query;
    return normalizeVisitor(visitor);
  }

  async function countVisitorsByStatus({ society_id, date, logTrace }) {
    const db = this;
    const dateStr = date || new Date().toISOString().slice(0, 10);

    const checkedInQuery = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.CHECKED_IN)
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    const checkedOutQuery = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.CHECKED_OUT)
      .whereRaw(`DATE(${VISITORS.COLUMNS.CHECK_OUT_AT} AT TIME ZONE 'UTC') = ?`, [dateStr])
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    const pendingQuery = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.PENDING)
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    logQuery({ logger: fastify.log, query: checkedInQuery, context: "Count Visitors By Status", logTrace });

    const [checkedIn, checkedOut, pending] = await Promise.all([
      checkedInQuery, checkedOutQuery, pendingQuery
    ]);

    return {
      checked_in: Number(checkedIn.total),
      checked_out: Number(checkedOut.total),
      pending: Number(pending.total)
    };
  }

  // ─── VISITOR PASSES ───────────────────────────────────────────────────────────

  async function createPass({ input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITOR_PASSES.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Visitor Pass", logTrace });
    const [pass] = await query;
    return pass;
  }

  async function findAllPasses({ filters, page, pageSize, logTrace }) {
    const db = this;
    const { society_id, unit_id, block_id, resident_id, is_active } = filters;

    const query = db(VISITOR_PASSES.NAME)
      .leftJoin("units", `${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.UNIT_ID}`, "units.unit_id")
      .leftJoin("residents", `${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.RESIDENT_ID}`, "residents.resident_id")
      .select(
        `${VISITOR_PASSES.NAME}.id`,
        `${VISITOR_PASSES.NAME}.society_id`,
        `${VISITOR_PASSES.NAME}.unit_id`,
        `${VISITOR_PASSES.NAME}.resident_id`,
        `${VISITOR_PASSES.NAME}.visitor_name`,
        `${VISITOR_PASSES.NAME}.visitor_mobile`,
        `${VISITOR_PASSES.NAME}.valid_from`,
        `${VISITOR_PASSES.NAME}.valid_until`,
        `${VISITOR_PASSES.NAME}.allowed_days`,
        `${VISITOR_PASSES.NAME}.allowed_time_from`,
        `${VISITOR_PASSES.NAME}.allowed_time_to`,
        `${VISITOR_PASSES.NAME}.qr_token`,
        `${VISITOR_PASSES.NAME}.pass_purpose`,
        `${VISITOR_PASSES.NAME}.is_active`,
        `${VISITOR_PASSES.NAME}.created_at`,
        `${VISITOR_PASSES.NAME}.updated_at`,
        db.raw("units.unit_number"),
        db.raw("residents.full_name as resident_name")
      )
      .where(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.SOCIETY_ID}`, society_id)
      .whereNull(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.DELETED_AT}`)
      .orderBy(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.CREATED_AT}`, "desc");

    if (unit_id !== undefined && unit_id !== "") query.andWhere(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.UNIT_ID}`, unit_id);
    if (block_id !== undefined && block_id !== "") query.andWhere("units.block_id", block_id);
    if (resident_id !== undefined && resident_id !== "") query.andWhere(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.RESIDENT_ID}`, resident_id);
    if (is_active !== undefined) query.andWhere(`${VISITOR_PASSES.NAME}.${VISITOR_PASSES.COLUMNS.IS_ACTIVE}`, is_active);

    logQuery({ logger: fastify.log, query, context: "Find All Visitor Passes", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findPassById({ id, society_id, logTrace }) {
    const db = this;
    const query = db(VISITOR_PASSES.NAME)
      .select("*")
      .where({ id, [VISITOR_PASSES.COLUMNS.SOCIETY_ID]: society_id })
      .whereNull(VISITOR_PASSES.COLUMNS.DELETED_AT)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Pass By Id", logTrace });
    return query;
  }

  async function findPassByQrToken({ qr_token, logTrace }) {
    const db = this;
    const query = db(VISITOR_PASSES.NAME)
      .select("*")
      .where({ [VISITOR_PASSES.COLUMNS.QR_TOKEN]: qr_token })
      .whereNull(VISITOR_PASSES.COLUMNS.DELETED_AT)
      .andWhere(VISITOR_PASSES.COLUMNS.IS_ACTIVE, true)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Pass By QR Token", logTrace });
    return query;
  }

  async function deactivatePass({ id, society_id, updated_by, logTrace }) {
    const db = this;
    const now = new Date().toISOString();
    const query = db(VISITOR_PASSES.NAME)
      .where({ id, [VISITOR_PASSES.COLUMNS.SOCIETY_ID]: society_id })
      .update({
        [VISITOR_PASSES.COLUMNS.IS_ACTIVE]: false,
        [VISITOR_PASSES.COLUMNS.DELETED_AT]: now,
        [VISITOR_PASSES.COLUMNS.UPDATED_AT]: now,
        [VISITOR_PASSES.COLUMNS.UPDATED_BY]: updated_by
      })
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Deactivate Pass", logTrace });
    const [pass] = await query;
    return pass;
  }

  async function updatePassById({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITOR_PASSES.NAME)
      .where({ id, [VISITOR_PASSES.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Update Pass By Id", logTrace });
    const [pass] = await query;
    return pass;
  }

  async function findDuplicateActivePass({ visitor_mobile, unit_id, society_id, logTrace }) {
    const db = this;
    const query = db(VISITOR_PASSES.NAME)
      .select("*")
      .where({
        [VISITOR_PASSES.COLUMNS.VISITOR_MOBILE]: visitor_mobile,
        [VISITOR_PASSES.COLUMNS.UNIT_ID]: unit_id,
        [VISITOR_PASSES.COLUMNS.SOCIETY_ID]: society_id,
        [VISITOR_PASSES.COLUMNS.IS_ACTIVE]: true
      })
      .whereNull(VISITOR_PASSES.COLUMNS.DELETED_AT)
      .where(VISITOR_PASSES.COLUMNS.VALID_UNTIL, ">=", db.fn.now())
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Duplicate Active Pass", logTrace });
    return query;
  }

  // ─── VISITOR INVITES ──────────────────────────────────────────────────────────

  async function createInvite({ input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITOR_INVITES.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Visitor Invite", logTrace });
    const [invite] = await query;
    return invite;
  }

  async function findAllInvites({ filters, page, pageSize, logTrace }) {
    const db = this;
    const { society_id, unit_id, block_id, resident_id, status, expected_date } = filters;

    const query = db(VISITOR_INVITES.NAME)
      .select("*")
      .where(VISITOR_INVITES.COLUMNS.SOCIETY_ID, society_id)
      .whereNull(VISITOR_INVITES.COLUMNS.DELETED_AT)
      .andWhere(VISITOR_INVITES.COLUMNS.IS_ACTIVE, true)
      .orderBy(VISITOR_INVITES.COLUMNS.CREATED_AT, "desc");

    if (unit_id !== undefined && unit_id !== "") query.andWhere(VISITOR_INVITES.COLUMNS.UNIT_ID, unit_id);
    if (block_id !== undefined && block_id !== "") {
      // Filter by block without widening the select() — avoids column-name collisions
      // (e.g. created_at) that a leftJoin("units") would introduce on a `select("*")` query.
      query.whereIn(VISITOR_INVITES.COLUMNS.UNIT_ID, db("units").select("unit_id").where("block_id", block_id));
    }
    if (resident_id !== undefined && resident_id !== "") query.andWhere(VISITOR_INVITES.COLUMNS.RESIDENT_ID, resident_id);
    if (status !== undefined && status !== "") query.andWhere(VISITOR_INVITES.COLUMNS.STATUS, status);
    if (expected_date !== undefined && expected_date !== "") query.andWhere(VISITOR_INVITES.COLUMNS.EXPECTED_DATE, expected_date);

    logQuery({ logger: fastify.log, query, context: "Find All Visitor Invites", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findInviteById({ id, society_id, logTrace }) {
    const db = this;
    const query = db(VISITOR_INVITES.NAME)
      .select("*")
      .where({ id, [VISITOR_INVITES.COLUMNS.SOCIETY_ID]: society_id })
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Invite By Id", logTrace });
    return query;
  }

  async function updateInviteStatus({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(VISITOR_INVITES.NAME)
      .where({ id, [VISITOR_INVITES.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Update Invite Status", logTrace });
    const [invite] = await query;
    return invite;
  }

  async function findActiveInviteByMobileAndDate({ visitor_mobile, unit_id, society_id, expected_date, logTrace }) {
    const db = this;
    const query = db(VISITOR_INVITES.NAME)
      .select("*")
      .where({
        [VISITOR_INVITES.COLUMNS.VISITOR_MOBILE]: visitor_mobile,
        [VISITOR_INVITES.COLUMNS.UNIT_ID]: unit_id,
        [VISITOR_INVITES.COLUMNS.SOCIETY_ID]: society_id,
        [VISITOR_INVITES.COLUMNS.STATUS]: VISITOR_INVITES.STATUS.PENDING,
        [VISITOR_INVITES.COLUMNS.IS_ACTIVE]: true
      })
      .whereNull(VISITOR_INVITES.COLUMNS.DELETED_AT)
      .andWhere(VISITOR_INVITES.COLUMNS.EXPECTED_DATE, expected_date)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Active Invite By Mobile And Date", logTrace });
    return query;
  }

  // ─── DELIVERY ENTRIES ─────────────────────────────────────────────────────────

  async function createDelivery({ input, trx, logTrace }) {
    const db = trx || this;
    const query = db(DELIVERY_ENTRIES.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Delivery Entry", logTrace });
    const [delivery] = await query;
    return delivery;
  }

  async function findAllDeliveries({ filters, page, pageSize, logTrace }) {
    const db = this;
    const { society_id, unit_id, block_id, resident_id, status, delivery_type, date_from, date_to } = filters;

    const query = db(DELIVERY_ENTRIES.NAME)
      .leftJoin("units", `${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.UNIT_ID}`, "units.unit_id")
      .leftJoin("residents", `${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.RESIDENT_ID}`, "residents.resident_id")
      .select(
        `${DELIVERY_ENTRIES.NAME}.id`,
        `${DELIVERY_ENTRIES.NAME}.society_id`,
        `${DELIVERY_ENTRIES.NAME}.unit_id`,
        `${DELIVERY_ENTRIES.NAME}.resident_id`,
        `${DELIVERY_ENTRIES.NAME}.delivery_type`,
        `${DELIVERY_ENTRIES.NAME}.delivery_from`,
        `${DELIVERY_ENTRIES.NAME}.tracking_number`,
        `${DELIVERY_ENTRIES.NAME}.delivered_by_name`,
        `${DELIVERY_ENTRIES.NAME}.delivered_by_mobile`,
        `${DELIVERY_ENTRIES.NAME}.vehicle_number`,
        `${DELIVERY_ENTRIES.NAME}.photo_url`,
        `${DELIVERY_ENTRIES.NAME}.received_at`,
        `${DELIVERY_ENTRIES.NAME}.delivered_to_resident_at`,
        `${DELIVERY_ENTRIES.NAME}.guard_id`,
        `${DELIVERY_ENTRIES.NAME}.status`,
        `${DELIVERY_ENTRIES.NAME}.delivery_notes`,
        `${DELIVERY_ENTRIES.NAME}.is_active`,
        `${DELIVERY_ENTRIES.NAME}.created_at`,
        `${DELIVERY_ENTRIES.NAME}.updated_at`,
        db.raw("units.unit_number"),
        db.raw("residents.full_name as resident_name")
      )
      .where(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.SOCIETY_ID}`, society_id)
      .whereNull(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.DELETED_AT}`)
      .andWhere(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.IS_ACTIVE}`, true)
      .orderBy(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.RECEIVED_AT}`, "desc");

    if (unit_id !== undefined && unit_id !== "") query.andWhere(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.UNIT_ID}`, unit_id);
    if (block_id !== undefined && block_id !== "") query.andWhere("units.block_id", block_id);
    if (resident_id !== undefined && resident_id !== "") query.andWhere(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.RESIDENT_ID}`, resident_id);
    if (status !== undefined && status !== "") query.andWhere(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.STATUS}`, status);
    if (delivery_type !== undefined && delivery_type !== "") query.andWhere(`${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.DELIVERY_TYPE}`, delivery_type);
    if (date_from !== undefined && date_from !== "") query.andWhereRaw(`DATE(${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.RECEIVED_AT} AT TIME ZONE 'UTC') >= ?`, [date_from]);
    if (date_to !== undefined && date_to !== "") query.andWhereRaw(`DATE(${DELIVERY_ENTRIES.NAME}.${DELIVERY_ENTRIES.COLUMNS.RECEIVED_AT} AT TIME ZONE 'UTC') <= ?`, [date_to]);

    logQuery({ logger: fastify.log, query, context: "Find All Deliveries", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findDeliveryById({ id, society_id, logTrace }) {
    const db = this;
    const query = db(DELIVERY_ENTRIES.NAME)
      .select("*")
      .where({ id, [DELIVERY_ENTRIES.COLUMNS.SOCIETY_ID]: society_id })
      .whereNull(DELIVERY_ENTRIES.COLUMNS.DELETED_AT)
      .andWhere(DELIVERY_ENTRIES.COLUMNS.IS_ACTIVE, true)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Delivery By Id", logTrace });
    return query;
  }

  async function markDelivered({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(DELIVERY_ENTRIES.NAME)
      .where({ id, [DELIVERY_ENTRIES.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Mark Delivery Delivered", logTrace });
    const [delivery] = await query;
    return delivery;
  }

  // ─── SOS ALERTS ───────────────────────────────────────────────────────────────

  async function createSosAlert({ input, trx, logTrace }) {
    const db = trx || this;
    const query = db(SOS_ALERTS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create SOS Alert", logTrace });
    const [alert] = await query;
    return alert;
  }

  async function findAllSosAlerts({ filters, page, pageSize, logTrace }) {
    const db = this;
    const { society_id, unit_id, block_id, resident_id, status, alert_type } = filters;

    const query = db(SOS_ALERTS.NAME)
      .leftJoin("units", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.UNIT_ID}`, "units.unit_id")
      .leftJoin("residents", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.RESIDENT_ID}`, "residents.resident_id")
      .select(
        `${SOS_ALERTS.NAME}.id`,
        `${SOS_ALERTS.NAME}.society_id`,
        `${SOS_ALERTS.NAME}.unit_id`,
        `${SOS_ALERTS.NAME}.resident_id`,
        `${SOS_ALERTS.NAME}.reported_by`,
        `${SOS_ALERTS.NAME}.alert_type`,
        `${SOS_ALERTS.NAME}.description`,
        `${SOS_ALERTS.NAME}.latitude`,
        `${SOS_ALERTS.NAME}.longitude`,
        `${SOS_ALERTS.NAME}.status`,
        `${SOS_ALERTS.NAME}.acknowledged_by`,
        `${SOS_ALERTS.NAME}.acknowledged_at`,
        `${SOS_ALERTS.NAME}.resolved_by`,
        `${SOS_ALERTS.NAME}.resolved_at`,
        `${SOS_ALERTS.NAME}.resolution_notes`,
        `${SOS_ALERTS.NAME}.is_active`,
        `${SOS_ALERTS.NAME}.created_at`,
        `${SOS_ALERTS.NAME}.updated_at`,
        db.raw("units.unit_number"),
        db.raw("residents.full_name as resident_name")
      )
      .where(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.SOCIETY_ID}`, society_id)
      .whereNull(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.DELETED_AT}`)
      .andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.IS_ACTIVE}`, true)
      .orderBy(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.CREATED_AT}`, "desc");

    if (unit_id !== undefined && unit_id !== "") query.andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.UNIT_ID}`, unit_id);
    if (block_id !== undefined && block_id !== "") query.andWhere("units.block_id", block_id);
    if (resident_id !== undefined && resident_id !== "") query.andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.RESIDENT_ID}`, resident_id);
    if (status !== undefined && status !== "") query.andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.STATUS}`, status);
    if (alert_type !== undefined && alert_type !== "") query.andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.ALERT_TYPE}`, alert_type);

    logQuery({ logger: fastify.log, query, context: "Find All SOS Alerts", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function findSosAlertById({ id, society_id, logTrace }) {
    const db = this;
    const query = db(SOS_ALERTS.NAME)
      .leftJoin("units", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.UNIT_ID}`, "units.unit_id")
      .leftJoin("residents", `${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.RESIDENT_ID}`, "residents.resident_id")
      .select(
        `${SOS_ALERTS.NAME}.*`,
        db.raw("units.unit_number"),
        db.raw("residents.full_name as resident_name")
      )
      .where({ [`${SOS_ALERTS.NAME}.id`]: id, [`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.SOCIETY_ID}`]: society_id })
      .whereNull(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.DELETED_AT}`)
      .andWhere(`${SOS_ALERTS.NAME}.${SOS_ALERTS.COLUMNS.IS_ACTIVE}`, true)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find SOS Alert By Id", logTrace });
    return query;
  }

  async function updateSosAlertStatus({ id, society_id, input, trx, logTrace }) {
    const db = trx || this;
    const query = db(SOS_ALERTS.NAME)
      .where({ id, [SOS_ALERTS.COLUMNS.SOCIETY_ID]: society_id })
      .update(input)
      .returning("*");
    logQuery({ logger: fastify.log, query, context: "Update SOS Alert Status", logTrace });
    const [alert] = await query;
    return alert;
  }

  // ─── DASHBOARD ────────────────────────────────────────────────────────────────

  async function getVisitorCounts({ society_id, date, logTrace }) {
    const db = this;
    const dateStr = date || new Date().toISOString().slice(0, 10);

    // "Today" is the UTC calendar day: dateStr comes from toISOString(), so the
    // DB-side date must also be computed in UTC — plain DATE(timestamptz) uses the
    // server session timezone and drifts around midnight.
    const todayVisitorsQ = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .whereRaw(`DATE(${VISITORS.COLUMNS.CREATED_AT} AT TIME ZONE 'UTC') = ?`, [dateStr])
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    const activeVisitorsQ = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.CHECKED_IN)
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    const pendingVisitorsQ = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.PENDING)
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    const checkedOutTodayQ = db(VISITORS.NAME)
      .count("* as total")
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .where(VISITORS.COLUMNS.STATUS, VISITORS.STATUS.CHECKED_OUT)
      .whereRaw(`DATE(${VISITORS.COLUMNS.CHECK_OUT_AT} AT TIME ZONE 'UTC') = ?`, [dateStr])
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .first();

    // Pending deliveries are counted regardless of received date: a package that
    // arrived yesterday and is still at the gate is still pending — the old
    // received-today filter made the count drop to 0 overnight.
    const deliveryPendingQ = db(DELIVERY_ENTRIES.NAME)
      .count("* as total")
      .where(DELIVERY_ENTRIES.COLUMNS.SOCIETY_ID, society_id)
      .where(DELIVERY_ENTRIES.COLUMNS.STATUS, DELIVERY_ENTRIES.STATUS.RECEIVED)
      .whereNull(DELIVERY_ENTRIES.COLUMNS.DELETED_AT)
      .andWhere(DELIVERY_ENTRIES.COLUMNS.IS_ACTIVE, true)
      .first();

    const activeSosQ = db(SOS_ALERTS.NAME)
      .count("* as total")
      .where(SOS_ALERTS.COLUMNS.SOCIETY_ID, society_id)
      .where(SOS_ALERTS.COLUMNS.STATUS, SOS_ALERTS.STATUS.ACTIVE)
      .whereNull(SOS_ALERTS.COLUMNS.DELETED_AT)
      .andWhere(SOS_ALERTS.COLUMNS.IS_ACTIVE, true)
      .first();

    logQuery({ logger: fastify.log, query: todayVisitorsQ, context: "Dashboard Visitor Counts", logTrace });

    const [today, active, pending, checkedOutToday, deliveryPending, activeSos] =
      await Promise.all([todayVisitorsQ, activeVisitorsQ, pendingVisitorsQ, checkedOutTodayQ, deliveryPendingQ, activeSosQ]);

    return {
      today_visitor_count: Number(today.total),
      active_visitors: Number(active.total),
      pending_visitors: Number(pending.total),
      checked_out_today: Number(checkedOutToday.total),
      delivery_pending_count: Number(deliveryPending.total),
      active_sos_count: Number(activeSos.total)
    };
  }

  async function findRecentVisitors({ society_id, limit, logTrace }) {
    const db = this;

    const SAFE_COLUMNS = [
      VISITORS.COLUMNS.ID,
      VISITORS.COLUMNS.SOCIETY_ID,
      VISITORS.COLUMNS.UNIT_ID,
      VISITORS.COLUMNS.RESIDENT_ID,
      VISITORS.COLUMNS.VISITOR_NAME,
      VISITORS.COLUMNS.VISITOR_MOBILE,
      VISITORS.COLUMNS.VISITOR_TYPE,
      VISITORS.COLUMNS.PURPOSE,
      VISITORS.COLUMNS.STATUS,
      VISITORS.COLUMNS.CHECK_IN_AT,
      VISITORS.COLUMNS.CHECK_OUT_AT,
      VISITORS.COLUMNS.CREATED_AT
    ];

    const query = db(VISITORS.NAME)
      .select(SAFE_COLUMNS)
      .where(VISITORS.COLUMNS.SOCIETY_ID, society_id)
      .whereNull(VISITORS.COLUMNS.DELETED_AT)
      .andWhere(VISITORS.COLUMNS.IS_ACTIVE, true)
      .orderBy(VISITORS.COLUMNS.CREATED_AT, "desc")
      .limit(limit || 5);

    logQuery({ logger: fastify.log, query, context: "Find Recent Visitors", logTrace });
    return query;
  }

  async function findRecentDeliveries({ society_id, limit, logTrace }) {
    const db = this;
    const query = db(DELIVERY_ENTRIES.NAME)
      .select("*")
      .where(DELIVERY_ENTRIES.COLUMNS.SOCIETY_ID, society_id)
      .whereNull(DELIVERY_ENTRIES.COLUMNS.DELETED_AT)
      .andWhere(DELIVERY_ENTRIES.COLUMNS.IS_ACTIVE, true)
      .orderBy(DELIVERY_ENTRIES.COLUMNS.RECEIVED_AT, "desc")
      .limit(limit || 5);

    logQuery({ logger: fastify.log, query, context: "Find Recent Deliveries", logTrace });
    return query;
  }

  async function findActiveAlerts({ society_id, logTrace }) {
    const db = this;
    const query = db(SOS_ALERTS.NAME)
      .select("*")
      .where(SOS_ALERTS.COLUMNS.SOCIETY_ID, society_id)
      .where(SOS_ALERTS.COLUMNS.STATUS, SOS_ALERTS.STATUS.ACTIVE)
      .whereNull(SOS_ALERTS.COLUMNS.DELETED_AT)
      .andWhere(SOS_ALERTS.COLUMNS.IS_ACTIVE, true)
      .orderBy(SOS_ALERTS.COLUMNS.CREATED_AT, "desc");

    logQuery({ logger: fastify.log, query, context: "Find Active SOS Alerts", logTrace });
    return query;
  }

  return {
    createVisitor,
    findAllVisitors,
    findVisitorById,
    updateVisitorById,
    checkIn,
    checkOut,
    findVisitorByQrToken,
    findVisitorByOtp,
    countVisitorsByStatus,
    createPass,
    findAllPasses,
    findPassById,
    findPassByQrToken,
    deactivatePass,
    updatePassById,
    findDuplicateActivePass,
    createInvite,
    findAllInvites,
    findInviteById,
    updateInviteStatus,
    findActiveInviteByMobileAndDate,
    createDelivery,
    findAllDeliveries,
    findDeliveryById,
    markDelivered,
    createSosAlert,
    findAllSosAlerts,
    findSosAlertById,
    updateSosAlertStatus,
    getVisitorCounts,
    findRecentVisitors,
    findRecentDeliveries,
    findActiveAlerts
  };
}

module.exports = visitorsRepo;
