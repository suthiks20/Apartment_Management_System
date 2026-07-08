const patrolRepoFactory = require("../repository/patrol");
const { SECURITY_PATROLS } = require("../commons/constants");
const CustomError = require("../../../app/errorHandler/CustomError");
function startPatrolService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "START_PATROL", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const society_id = user.role === "SUPER_ADMIN" && body?.society_id ? body.society_id : user?.society_id;
    const guard_id = user.user_id;
    const now = new Date().toISOString();
    
    if (!society_id) {
      throw CustomError.create({ httpCode: 400, message: "Please select a society before starting patrol.", code: "BAD_REQUEST" });
    }
    const existing = await repo.findActivePatrolByGuard.call(knex, { guard_id, society_id, logTrace });
    if (existing) {
      fastify.log.info({ module: "PATROL", operation: "START_PATROL_EXISTING", session_id: existing.id, guard_id, status: existing.patrol_status, society_id, logTrace });
      return { success: true, message: "Active patrol session already exists", data: existing };
    }
    const totalPointsRow = await knex("patrol_qr_points").count("id as count").where({ society_id, is_active: true }).first();
    const totalPoints = parseInt(totalPointsRow?.count ?? 0, 10);
    const insertData = {
      society_id,
      guard_id,
      started_at: now,
      patrol_status: SECURITY_PATROLS.STATUS.ACTIVE,
      total_points: totalPoints,
      scanned_points: 0,
      completion_pct: 0,
      created_at: now,
      updated_at: now,
    };
    console.log("Patrol Insert Payload (fixed):", insertData);
    const patrol = await repo.createPatrol.call(knex, { input: insertData, logTrace });
    fastify.log.info({ module: "PATROL", operation: "START_PATROL_RESULT", session_id: patrol.id, guard_id, status: patrol.patrol_status, started_at: patrol.started_at, completed_at: patrol.completed_at, logTrace });
    return { success: true, message: "Patrol started", data: patrol };
  };
}
module.exports = startPatrolService;
