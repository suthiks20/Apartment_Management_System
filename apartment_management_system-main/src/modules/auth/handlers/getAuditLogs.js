const getAuditLogsService = require('../services/getAuditLogs');

/**
 * Handler for GET /audit-logs
 */
function getAuditLogsHandler(fastify) {
  const getAuditLogs = getAuditLogsService(fastify);
  return async (request, reply) => {
    const { query, logTrace } = request;
    const callerRole = request.user.role;
    const callerSocietyId = request.user.society_id;
    const response = await getAuditLogs({ query, callerRole, callerSocietyId, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = getAuditLogsHandler;
