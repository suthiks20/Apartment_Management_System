const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");

function getVisitorByIdService(fastify) {
  return async ({ params, query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "GET_VISITOR_BY_ID", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;
    const visitor = await repo.findVisitorById.call(knex, { id: params.id, society_id, logTrace });
    if (!visitor) throw CustomError.create({ httpCode: 404, message: "Visitor not found", code: "NOT_FOUND" });

    // Self-service residents (resident_id on the JWT) may only read visitors tied to
    // their own unit — society-only scoping above otherwise exposes every unit's
    // visitor detail. Staff/admin (no resident_id) keep full society-wide access.
    if (user.resident_id && String(visitor.unit_id) !== String(user.unit_id)) {
      throw CustomError.create({ httpCode: 403, message: "Access denied", code: "REQUEST_FORBIDDEN" });
    }

    const safe = { ...visitor };
    delete safe.otp;

    return { success: true, message: "Visitor fetched successfully", data: safe };
  };
}

module.exports = getVisitorByIdService;
