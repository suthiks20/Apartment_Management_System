const crypto = require("crypto");
const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITORS } = require("../commons/constants");

function checkInPassService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CHECK_IN_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id: passId } = params;
    const society_id = user.role === "SUPER_ADMIN" && body.society_id
      ? body.society_id
      : user.society_id;

    const visitor = await knex.transaction(async trx => {
      const pass = await repo.findPassById({ id: passId, society_id, logTrace, trx });
      if (!pass) throw CustomError.create({ httpCode: 404, message: "Pass not found", code: "NOT_FOUND" });
      if (!pass.is_active) throw CustomError.create({ httpCode: 422, message: "Pass is not active", code: "UNPROCESSABLE_ENTITY" });

      const now = new Date();
      if (pass.valid_from && new Date(pass.valid_from) > now) throw CustomError.create({ httpCode: 422, message: "Pass is not yet valid", code: "UNPROCESSABLE_ENTITY" });
      if (pass.valid_until && new Date(pass.valid_until) < now) throw CustomError.create({ httpCode: 422, message: "Pass has expired", code: "UNPROCESSABLE_ENTITY" });

      const visitor_id = crypto.randomUUID();
      const createdAt = new Date().toISOString();

      const newVisitorInput = {
        id: visitor_id,
        society_id,
        unit_id: pass.unit_id || null,
        resident_id: pass.resident_id || null,
        visitor_name: pass.visitor_name,
        visitor_mobile: pass.visitor_mobile || null,
        visitor_type: VISITORS.TYPE.RECURRING,
        purpose: pass.pass_purpose || null,
        status: VISITORS.STATUS.PENDING,
        is_active: true,
        created_by: user.user_id,
        updated_by: user.user_id,
        created_at: createdAt,
        updated_at: createdAt
      };

      await repo.createVisitor({ input: newVisitorInput, trx, logTrace });

      // Now perform the usual check-in for the newly created visitor
      const updateInput = {
        [VISITORS.COLUMNS.STATUS]: VISITORS.STATUS.CHECKED_IN,
        [VISITORS.COLUMNS.CHECK_IN_AT]: new Date().toISOString(),
        [VISITORS.COLUMNS.GUARD_ID]: user.user_id,
        [VISITORS.COLUMNS.UPDATED_BY]: user.user_id,
        [VISITORS.COLUMNS.UPDATED_AT]: new Date().toISOString()
      };

      return repo.checkIn({ id: visitor_id, society_id, input: updateInput, trx, logTrace });
    });

    return { success: true, message: "Pass check-in successful", data: visitor };
  };
}

module.exports = checkInPassService;
