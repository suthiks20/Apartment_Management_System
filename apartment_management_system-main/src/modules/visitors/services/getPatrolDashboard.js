const { SECURITY_PATROLS, PATROL_FRAUD_FLAGS } = require("../commons/constants");
function getPatrolDashboardService(fastify) {
  return async ({ user, query, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "GET_DASHBOARD", user_id: user && user.user_id, role: user && user.role, user_society: user && user.society_id, query, logTrace });
    const knex = await fastify.knex;
    const society_id = (user && user.role === "SUPER_ADMIN" && query && query.society_id) ? Number(query.society_id) : (user && user.society_id);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString();
    const [totalPoints, activePatrols, completedToday, incompleteToday, abandonedToday, unreviewed] = await Promise.all([
      knex("patrol_qr_points").count("id as count").where({ society_id }).first().then(r => parseInt(r.count, 10)),
      knex(SECURITY_PATROLS.NAME).count("id as count").where({ society_id, patrol_status: SECURITY_PATROLS.STATUS.ACTIVE }).first().then(r => parseInt(r.count, 10)),
      knex(SECURITY_PATROLS.NAME).count("id as count").where({ society_id, patrol_status: SECURITY_PATROLS.STATUS.COMPLETED }).first().then(r => parseInt(r.count, 10)),
      knex(SECURITY_PATROLS.NAME).count("id as count").where({ society_id, patrol_status: SECURITY_PATROLS.STATUS.INCOMPLETE }).where("started_at", ">=", todayIso).first().then(r => parseInt(r.count, 10)),
      knex(SECURITY_PATROLS.NAME).count("id as count").where({ society_id, patrol_status: SECURITY_PATROLS.STATUS.ABANDONED }).where("started_at", ">=", todayIso).first().then(r => parseInt(r.count, 10)),
      knex(PATROL_FRAUD_FLAGS.NAME).count("id as count").where({ society_id, is_reviewed: false }).first().then(r => parseInt(r.count, 10))
    ]);
      fastify.log.info({ module: "PATROL", operation: "GET_DASHBOARD_COUNTS", society_id, total_qr_points: totalPoints, active_patrols: activePatrols, completed_patrols: completedToday });
      const recentPatrols = await knex(SECURITY_PATROLS.NAME)
        .leftJoin("staff", `${SECURITY_PATROLS.NAME}.guard_id`, "staff.id")
        .select(
          `${SECURITY_PATROLS.NAME}.*`,
          knex.raw("staff.name as guard_name"),
          knex.raw("staff.role as guard_role")
        )
        .where({ [`${SECURITY_PATROLS.NAME}.society_id`]: society_id })
        .orderBy(`${SECURITY_PATROLS.NAME}.started_at`, "desc")
        .limit(10);
      fastify.log.info({ module: "PATROL", operation: "GET_DASHBOARD_RECENT", society_id, recent_count: recentPatrols.length });
    return { success: true, data: { total_qr_points: totalPoints, active_patrols: activePatrols, completed_today: completedToday, incomplete_today: incompleteToday, abandoned_today: abandonedToday, unreviewed_fraud_flags: unreviewed, recent_patrols: recentPatrols } };
  };
}
module.exports = getPatrolDashboardService;
