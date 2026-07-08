const { logQuery } = require("../../../app/commons/helpers");
const {
  PATROL_QR_POINTS, SECURITY_PATROLS, PATROL_SCAN_LOGS, PATROL_FRAUD_FLAGS
} = require("../commons/constants");

function patrolRepo(fastify) {
  let patrolQrPointsHasRouteName;

  async function hasPatrolRouteNameColumn(db) {
    if (patrolQrPointsHasRouteName === undefined) {
      patrolQrPointsHasRouteName = await db.schema.hasColumn(PATROL_QR_POINTS.NAME, "route_name");
    }
    return patrolQrPointsHasRouteName;
  }

  async function createQrPoint({ input, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_QR_POINTS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create QR Point", logTrace });
    const [row] = await query;
    return row;
  }

  async function findQrPointById({ id, society_id, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_QR_POINTS.NAME).select("*").where({ id, society_id }).first();
    logQuery({ logger: fastify.log, query, context: "Find QR Point By Id", logTrace });
    return query;
  }

  async function findAllQrPoints({ society_id, block_name, is_active, search, page = 1, pageSize = 20, logTrace }) {
    const db = this;
    const query = db(PATROL_QR_POINTS.NAME)
      .select("*")
      .where({ society_id })
      .modify(q => { if (is_active !== undefined) q.where({ is_active }); })
      .modify(q => { if (block_name) q.where({ block_name }); })
      .modify(q => {
        if (search) {
          q.where(builder => {
            builder
              .whereILike("label", `%${search}%`)
              .orWhereILike("block_name", `%${search}%`)
              .orWhereILike("route_name", `%${search}%`);
          });
        }
      })
      .orderBy("block_name")
      .orderBy("floor_number");
    logQuery({ logger: fastify.log, query, context: "Find All QR Points", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  async function updateQrPoint({ id, society_id, input, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_QR_POINTS.NAME).returning("*").where({ id, society_id }).update(input);
    logQuery({ logger: fastify.log, query, context: "Update QR Point", logTrace });
    const [row] = await query;
    return row;
  }

  async function createPatrol({ input, logTrace, trx }) {
    const db = trx || this;
    const query = db(SECURITY_PATROLS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Patrol", logTrace });
    const [row] = await query;
    return row;
  }

  async function findPatrolById({ id, society_id, logTrace, trx }) {
    const db = trx || this;
    const query = db(SECURITY_PATROLS.NAME).select("*").where({ id });
    if (society_id !== undefined && society_id !== null) {
      query.where({ society_id });
    }
    logQuery({ logger: fastify.log, query, context: "Find Patrol By Id", logTrace });
    return query.first();
  }

  async function findActivePatrolByGuard({ guard_id, society_id, logTrace }) {
    const db = this;
    const query = db(SECURITY_PATROLS.NAME)
      .select("*")
      .where({ guard_id, society_id })
      .whereIn("patrol_status", SECURITY_PATROLS.OPEN_STATUSES)
      .whereNull("completed_at")
      .orderBy("started_at", "desc")
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Active Patrol By Guard", logTrace });
    return query;
  }

  async function updatePatrol({ id, society_id, input, logTrace, trx }) {
    const db = trx || this;
    const query = db(SECURITY_PATROLS.NAME).returning("*").where({ id });
    if (society_id !== undefined && society_id !== null) {
      query.where({ society_id });
    }
    query.update(input);
    logQuery({ logger: fastify.log, query, context: "Update Patrol", logTrace });
    const [row] = await query;
    return row;
  }

  async function findAllPatrols({ society_id, guard_id, date_from, date_to, status, page = 1, pageSize = 20, logTrace }) {
    const db = this;
    const hasRouteName = await hasPatrolRouteNameColumn(db);
    const routeNameExpression = hasRouteName
      ? `${PATROL_QR_POINTS.NAME}.route_name`
      : `${PATROL_QR_POINTS.NAME}.label`;
    fastify.log.info({
      module: "PATROL",
      layer: "REPOSITORY",
      operation: "FIND_ALL_PATROLS",
      filters: { society_id, guard_id, date_from, date_to, status, page, pageSize },
      has_route_name_column: hasRouteName,
      logTrace
    });
    const query = db(SECURITY_PATROLS.NAME)
      .leftJoin("staff", `${SECURITY_PATROLS.NAME}.guard_id`, "staff.id")
      .joinRaw(`
        LEFT JOIN LATERAL (
          SELECT ${routeNameExpression} AS route_name
          FROM ${PATROL_SCAN_LOGS.NAME}
          INNER JOIN ${PATROL_QR_POINTS.NAME} ON ${PATROL_SCAN_LOGS.NAME}.qr_point_id = ${PATROL_QR_POINTS.NAME}.id
          WHERE ${PATROL_SCAN_LOGS.NAME}.patrol_id = ${SECURITY_PATROLS.NAME}.id
          ORDER BY ${PATROL_SCAN_LOGS.NAME}.scanned_at ASC
          LIMIT 1
        ) first_scan ON true
      `)
      .select(
        `${SECURITY_PATROLS.NAME}.*`,
        db.raw("staff.name as guard_name"),
        db.raw("staff.role as guard_role"),
        db.raw("first_scan.route_name as route_name")
      )
      .where({ [`${SECURITY_PATROLS.NAME}.society_id`]: society_id })
      .modify(q => { if (guard_id !== undefined && guard_id !== "") q.where({ [`${SECURITY_PATROLS.NAME}.guard_id`]: guard_id }); })
      .modify(q => { if (status !== undefined && status !== "") q.where({ [`${SECURITY_PATROLS.NAME}.patrol_status`]: status }); })
      .modify(q => { if (date_from !== undefined && date_from !== "") q.where(`${SECURITY_PATROLS.NAME}.started_at`, ">=", date_from); })
      .modify(q => { if (date_to !== undefined && date_to !== "") q.where(`${SECURITY_PATROLS.NAME}.started_at`, "<=", date_to); })
      .orderBy(`${SECURITY_PATROLS.NAME}.started_at`, "desc");
    logQuery({ logger: fastify.log, query, context: "Find All Patrols", logTrace });
    try {
      const result = await query.paginate({ currentPage: page, pageSize });
      return {
        data: result.data || [],
        pagination: result.meta && result.meta.pagination
          ? result.meta.pagination
          : { total: 0, page, page_size: pageSize, total_pages: 0 }
      };
    } catch (error) {
      fastify.log.error({
        module: "PATROL",
        layer: "REPOSITORY",
        operation: "FIND_ALL_PATROLS_FAILED",
        filters: { society_id, guard_id, date_from, date_to, status, page, pageSize },
        sql: query.toString(),
        err: {
          message: error.message,
          stack: error.stack,
          code: error.code
        },
        logTrace
      });
      throw error;
    }
  }

  async function createScanLog({ input, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_SCAN_LOGS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Scan Log", logTrace });
    const [row] = await query;
    return row;
  }

  async function findRecentScanByGuardAndPoint({ guard_id, qr_point_id, since, logTrace }) {
    const db = this;
    const query = db(PATROL_SCAN_LOGS.NAME)
      .select("*")
      .where({ guard_id, qr_point_id })
      .where("scanned_at", ">=", since)
      .where("scan_status", PATROL_SCAN_LOGS.STATUS.SUCCESS)
      .first();
    logQuery({ logger: fastify.log, query, context: "Find Recent Scan", logTrace });
    return query;
  }

  async function findScanLogsForPatrol({ patrol_id, logTrace }) {
    const db = this;
    const query = db(PATROL_SCAN_LOGS.NAME)
      .join(PATROL_QR_POINTS.NAME, `${PATROL_SCAN_LOGS.NAME}.qr_point_id`, `${PATROL_QR_POINTS.NAME}.id`)
      .select([
        `${PATROL_SCAN_LOGS.NAME}.*`,
        `${PATROL_QR_POINTS.NAME}.label as point_label`,
        `${PATROL_QR_POINTS.NAME}.label as label`,
        `${PATROL_QR_POINTS.NAME}.block_name`,
        `${PATROL_QR_POINTS.NAME}.floor_number`
      ])
      .where({ [`${PATROL_SCAN_LOGS.NAME}.patrol_id`]: patrol_id })
      .orderBy(`${PATROL_SCAN_LOGS.NAME}.scanned_at`, "asc");
    logQuery({ logger: fastify.log, query, context: "Find Scan Logs For Patrol", logTrace });
    return query;
  }

  async function countSuccessfulScansForPatrol({ patrol_id, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_SCAN_LOGS.NAME)
      .count("id as count")
      .where({ patrol_id, scan_status: PATROL_SCAN_LOGS.STATUS.SUCCESS })
      .first();
    logQuery({ logger: fastify.log, query, context: "Count Successful Scans", logTrace });
    const row = await query;
    return parseInt(row.count, 10);
  }

  async function countRapidScans({ guard_id, society_id, since, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_SCAN_LOGS.NAME)
      .count("id as count")
      .where({ guard_id, society_id })
      .where("scanned_at", ">=", since)
      .first();
    logQuery({ logger: fastify.log, query, context: "Count Rapid Scans", logTrace });
    const row = await query;
    return parseInt(row.count, 10);
  }

  async function createFraudFlag({ input, logTrace, trx }) {
    const db = trx || this;
    const query = db(PATROL_FRAUD_FLAGS.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Fraud Flag", logTrace });
    const [row] = await query;
    return row;
  }

  async function findFraudFlags({ society_id, is_reviewed, page = 1, pageSize = 20, logTrace }) {
    const db = this;
    console.log("Applied Filters (findFraudFlags):", { society_id, is_reviewed, page, pageSize });
    const query = db(PATROL_FRAUD_FLAGS.NAME)
      .select("*")
      .where({ society_id })
      .modify(q => { if (is_reviewed !== undefined) q.where({ is_reviewed }); })
      .orderBy("flagged_at", "desc");
    logQuery({ logger: fastify.log, query, context: "Find Fraud Flags", logTrace });
    return query.paginate({ currentPage: page, pageSize });
  }

  return {
    createQrPoint, findQrPointById, findAllQrPoints, updateQrPoint,
    createPatrol, findPatrolById, findActivePatrolByGuard, updatePatrol, findAllPatrols,
    createScanLog, findRecentScanByGuardAndPoint, findScanLogsForPatrol,
    countSuccessfulScansForPatrol, countRapidScans,
    createFraudFlag, findFraudFlags
  };
}

module.exports = patrolRepo;
