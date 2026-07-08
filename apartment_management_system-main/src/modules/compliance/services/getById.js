const complianceRepo = require("../repository/compliance");
const CustomError = require("../../../app/errorHandler/CustomError");

function getComplianceByIdService(fastify) {
  const { findById } = complianceRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: "get compliance by id service", logTrace });
    const knex = await fastify.knex;
    const record = await findById.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: "Compliance not found", code: "NOT_FOUND" });
    return record;
  };
}

module.exports = getComplianceByIdService;
