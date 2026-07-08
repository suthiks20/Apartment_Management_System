const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITORS, VISITOR_INVITES } = require("../commons/constants");
const { verifyQrToken } = require("../commons/qrToken");

function checkInService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CHECK_IN", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" && body.society_id
      ? body.society_id
      : user.society_id;

    const visitor = await knex.transaction(async trx => {
      const existing = await repo.findVisitorById({ id, society_id, logTrace, trx });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "Visitor not found", code: "NOT_FOUND" });

      if (existing.is_blacklisted) throw CustomError.create({ httpCode: 422, message: "Visitor is blacklisted", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.CHECKED_IN) throw CustomError.create({ httpCode: 409, message: "Visitor already checked in", code: "CONFLICT" });
      if (existing.status === VISITORS.STATUS.CHECKED_OUT) throw CustomError.create({ httpCode: 422, message: "Visitor has already checked out", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.EXPIRED) throw CustomError.create({ httpCode: 422, message: "Visitor entry has expired", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.REJECTED) throw CustomError.create({ httpCode: 422, message: "Visitor entry was rejected", code: "UNPROCESSABLE_ENTITY" });

      const updateInput = {
        [VISITORS.COLUMNS.STATUS]: VISITORS.STATUS.CHECKED_IN,
        [VISITORS.COLUMNS.CHECK_IN_AT]: new Date().toISOString(),
        [VISITORS.COLUMNS.GUARD_ID]: user.user_id,
        [VISITORS.COLUMNS.UPDATED_BY]: user.user_id,
        [VISITORS.COLUMNS.UPDATED_AT]: new Date().toISOString()
      };

      if (body.otp) {
        if (!existing.otp || existing.otp !== body.otp) {
          throw CustomError.create({ httpCode: 422, message: "Invalid OTP", code: "UNPROCESSABLE_ENTITY" });
        }
        if (!existing.otp_expires_at || new Date(existing.otp_expires_at) <= new Date()) {
          throw CustomError.create({ httpCode: 422, message: "OTP has expired", code: "UNPROCESSABLE_ENTITY" });
        }
        updateInput[VISITORS.COLUMNS.OTP] = null;
        updateInput[VISITORS.COLUMNS.OTP_EXPIRES_AT] = null;
      } else if (body.qr_token) {
        try {
          const decoded = verifyQrToken(body.qr_token, process.env.QR_TOKEN_SECRET);
          if (decoded.visitor_id !== id || (society_id && decoded.society_id !== society_id)) {
            throw new Error("Token payload mismatch");
          }
        } catch (err) {
          throw CustomError.create({ httpCode: 422, message: "Invalid or expired QR token", code: "UNPROCESSABLE_ENTITY" });
        }
      }

      if (existing.visitor_mobile && existing.unit_id) {
        const today = new Date().toISOString().slice(0, 10);
        const invite = await repo.findActiveInviteByMobileAndDate.call(trx, {
          visitor_mobile: existing.visitor_mobile,
          unit_id: existing.unit_id,
          society_id,
          expected_date: today,
          logTrace
        });
        if (invite) {
          await repo.updateInviteStatus({
            id: invite.id,
            society_id,
            input: {
              [VISITOR_INVITES.COLUMNS.STATUS]: VISITOR_INVITES.STATUS.USED,
              [VISITOR_INVITES.COLUMNS.UPDATED_AT]: new Date().toISOString()
            },
            trx,
            logTrace
          });
          updateInput[VISITORS.COLUMNS.INVITE_ID] = invite.id;
        }
      }

      return repo.checkIn({ id, society_id, input: updateInput, trx, logTrace });
    });

    return { success: true, message: "Visitor checked in successfully", data: visitor };
  };
}

module.exports = checkInService;
