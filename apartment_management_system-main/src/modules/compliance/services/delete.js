const complianceRepo = require("../repository/compliance");
const CustomError = require("../../../app/errorHandler/CustomError");

function deleteComplianceService(fastify) {
  const { deleteById } = complianceRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "delete compliance service", logTrace });
    const knex = await fastify.knex;
    const deleted = await deleteById.call(knex, { id, logTrace });
    if (!deleted) throw CustomError.create({ httpCode: 404, message: "Compliance not found", code: "NOT_FOUND" });
    return deleted;
  };
}

module.exports = deleteComplianceService;
