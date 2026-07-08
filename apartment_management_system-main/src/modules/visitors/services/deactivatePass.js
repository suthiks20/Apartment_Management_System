const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");

const ALLOWED_ROLES = ["ADMIN", "SUPER_ADMIN"];

function deactivatePassService(fastify) {
  return async ({ params, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "DEACTIVATE_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.society_id;

    const pass = await repo.findPassById.call(knex, { id, society_id, logTrace });
    if (!pass) throw CustomError.create({ httpCode: 404, message: "Pass not found", code: "NOT_FOUND" });
    if (!pass.is_active) throw CustomError.create({ httpCode: 409, message: "Pass is already deactivated", code: "CONFLICT" });

    const canDeactivate = ALLOWED_ROLES.includes(user.role) || pass.resident_id === user.user_id;
    if (!canDeactivate) throw CustomError.create({ httpCode: 403, code: "REQUEST_FORBIDDEN" });

    const updated = await repo.deactivatePass.call(knex, { id, society_id, updated_by: user.user_id, logTrace });

    return { success: true, message: "Pass deactivated successfully", data: updated };
  };
}

module.exports = deactivatePassService;
