const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITOR_INVITES } = require("../commons/constants");

const ALLOWED_ROLES = ["ADMIN", "SUPER_ADMIN"];

function revokeInviteService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "REVOKE_INVITE", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.society_id;

    const invite = await knex.transaction(async trx => {
      const existing = await repo.findInviteById.call(knex, { id, society_id, logTrace });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "Invite not found", code: "NOT_FOUND" });
      if (!existing.is_active) throw CustomError.create({ httpCode: 404, message: "Invite not found", code: "NOT_FOUND" });

      if (existing.status === VISITOR_INVITES.STATUS.USED) throw CustomError.create({ httpCode: 422, message: "Cannot revoke an invite that has already been used", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITOR_INVITES.STATUS.REVOKED) throw CustomError.create({ httpCode: 409, message: "Invite is already revoked", code: "CONFLICT" });
      if (existing.status === VISITOR_INVITES.STATUS.EXPIRED) throw CustomError.create({ httpCode: 422, message: "Cannot revoke an expired invite", code: "UNPROCESSABLE_ENTITY" });

      const canRevoke = ALLOWED_ROLES.includes(user.role) || existing.resident_id === user.user_id;
      if (!canRevoke) throw CustomError.create({ httpCode: 403, code: "REQUEST_FORBIDDEN" });

      const revoke_reason = body.revoke_reason?.trim() || null;
      const now = new Date().toISOString();

      return repo.updateInviteStatus({
        id,
        society_id,
        input: {
          [VISITOR_INVITES.COLUMNS.STATUS]: VISITOR_INVITES.STATUS.REVOKED,
          [VISITOR_INVITES.COLUMNS.REVOKE_REASON]: revoke_reason,
          [VISITOR_INVITES.COLUMNS.REVOKED_BY]: user.user_id,
          [VISITOR_INVITES.COLUMNS.IS_ACTIVE]: false,
          [VISITOR_INVITES.COLUMNS.UPDATED_AT]: now,
          [VISITOR_INVITES.COLUMNS.UPDATED_BY]: user.user_id
        },
        trx,
        logTrace
      });
    });

    return { success: true, message: "Invite revoked successfully", data: invite };
  };
}

module.exports = revokeInviteService;
