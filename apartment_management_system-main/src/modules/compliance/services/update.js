const complianceRepo = require("../repository/compliance");
const CustomError = require("../../../app/errorHandler/CustomError");

function updateComplianceService(fastify) {
  const { updateById } = complianceRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: "update compliance service", logTrace });
    const knex = await fastify.knex;
    const updated = await updateById.call(knex, { id, input: body, logTrace });
    if (!updated) throw CustomError.create({ httpCode: 404, message: "Compliance not found", code: "NOT_FOUND" });
    return updated;
  };
}

module.exports = updateComplianceService;
