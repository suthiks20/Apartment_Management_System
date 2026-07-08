const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { SOS_ALERTS } = require("../commons/constants");

const ALLOWED_ROLES = ["SECURITY", "ADMIN", "SUPER_ADMIN"];

const VALID_TRANSITIONS = {
  [SOS_ALERTS.STATUS.ACTIVE]: [SOS_ALERTS.STATUS.ACKNOWLEDGED, SOS_ALERTS.STATUS.RESOLVED],
  [SOS_ALERTS.STATUS.ACKNOWLEDGED]: [SOS_ALERTS.STATUS.RESOLVED]
};

function resolveSosAlertService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "RESOLVE_SOS_ALERT", user_id: user.user_id, society_id: user.society_id, logTrace });

    if (!ALLOWED_ROLES.includes(user.role)) {
      throw CustomError.create({ httpCode: 403, code: "REQUEST_FORBIDDEN" });
    }

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" && body.society_id
      ? body.society_id
      : user.society_id;

    const alert = await knex.transaction(async trx => {
      const existing = await repo.findSosAlertById.call(knex, { id, society_id, logTrace });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "SOS alert not found", code: "NOT_FOUND" });

      if (existing.status === SOS_ALERTS.STATUS.RESOLVED) {
        throw CustomError.create({ httpCode: 409, message: "Alert is already resolved", code: "CONFLICT" });
      }

      const allowedNext = VALID_TRANSITIONS[existing.status] || [];
      if (!allowedNext.includes(body.status)) {
        throw CustomError.create({ httpCode: 422, message: `Invalid status transition from ${existing.status} to ${body.status}`, code: "UNPROCESSABLE_ENTITY" });
      }

      const now = new Date().toISOString();
      const updateInput = {
        [SOS_ALERTS.COLUMNS.STATUS]: body.status,
        [SOS_ALERTS.COLUMNS.UPDATED_AT]: now,
        [SOS_ALERTS.COLUMNS.UPDATED_BY]: user.user_id
      };

      if (body.status === SOS_ALERTS.STATUS.ACKNOWLEDGED) {
        updateInput[SOS_ALERTS.COLUMNS.ACKNOWLEDGED_BY] = user.user_id;
        updateInput[SOS_ALERTS.COLUMNS.ACKNOWLEDGED_AT] = now;
      }

      if (body.status === SOS_ALERTS.STATUS.RESOLVED) {
        updateInput[SOS_ALERTS.COLUMNS.RESOLVED_BY] = user.user_id;
        updateInput[SOS_ALERTS.COLUMNS.RESOLVED_AT] = now;
        updateInput[SOS_ALERTS.COLUMNS.RESOLUTION_NOTES] = body.resolution_notes?.trim() || null;
      }

      return repo.updateSosAlertStatus({ id, society_id, input: updateInput, trx, logTrace });
    });

    return { success: true, message: "SOS alert updated successfully", data: alert };
  };
}

module.exports = resolveSosAlertService;
