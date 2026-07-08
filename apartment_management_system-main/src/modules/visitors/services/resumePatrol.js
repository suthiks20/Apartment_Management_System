const patrolRepoFactory = require("../repository/patrol");
const { SECURITY_PATROLS } = require("../commons/constants");
const CustomError = require("../../../app/errorHandler/CustomError");

function resumePatrolService(fastify) {
  return async ({ params, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "RESUME_PATROL", user_id: user.user_id, role: user.role, society_id: user.society_id, session_id: params.id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" ? undefined : user.society_id;
    const now = new Date().toISOString();
    fastify.log.info({ module: "PATROL", operation: "RESUME_PATROL_LOOKUP", session_id: id, lookup_society_id: society_id, logTrace });

    const patrol = await repo.findPatrolById.call(knex, { id, society_id, logTrace });
    if (!patrol) throw CustomError.create({ httpCode: 404, message: "Patrol not found", code: "NOT_FOUND" });
    if (patrol.guard_id !== user.user_id) throw CustomError.create({ httpCode: 403, message: "Not your patrol", code: "FORBIDDEN" });
    if (patrol.patrol_status !== SECURITY_PATROLS.STATUS.PAUSED) {
      throw CustomError.create({ httpCode: 409, message: "Only paused patrols can be resumed", code: "CONFLICT" });
    }

    const updated = await repo.updatePatrol.call(knex, {
      id,
      society_id,
      input: { patrol_status: SECURITY_PATROLS.STATUS.ACTIVE, updated_at: now },
      logTrace
    });

    return { success: true, message: "Patrol resumed", data: updated };
  };
}

module.exports = resumePatrolService;
