const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITORS } = require("../commons/constants");

function checkOutService(fastify) {
  return async ({ params, query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CHECK_OUT", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;

    const visitor = await knex.transaction(async trx => {
      const existing = await repo.findVisitorById({ id, society_id, logTrace, trx });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "Visitor not found", code: "NOT_FOUND" });

      if (existing.status === VISITORS.STATUS.CHECKED_OUT) throw CustomError.create({ httpCode: 422, message: "Visitor has already checked out", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.EXPIRED) throw CustomError.create({ httpCode: 422, message: "Visitor entry has expired", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.REJECTED) throw CustomError.create({ httpCode: 422, message: "Visitor entry was rejected", code: "UNPROCESSABLE_ENTITY" });
      if (existing.status === VISITORS.STATUS.PENDING) throw CustomError.create({ httpCode: 422, message: "Visitor is not currently checked in", code: "UNPROCESSABLE_ENTITY" });

      const now = new Date().toISOString();
      return repo.checkOut({
        id,
        society_id,
        input: {
          [VISITORS.COLUMNS.STATUS]: VISITORS.STATUS.CHECKED_OUT,
          [VISITORS.COLUMNS.CHECK_OUT_AT]: now,
          [VISITORS.COLUMNS.UPDATED_BY]: user.user_id,
          [VISITORS.COLUMNS.UPDATED_AT]: now
        },
        trx,
        logTrace
      });
    });

    return { success: true, message: "Visitor checked out successfully", data: visitor };
  };
}

module.exports = checkOutService;
