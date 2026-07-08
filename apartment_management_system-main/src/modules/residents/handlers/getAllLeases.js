const getAllLeasesService = require('../services/getAllLeases');

function getAllLeasesHandler(fastify) {
  const getAllLeases = getAllLeasesService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const user = request.user;
      const societyId = Number(request.query.society_id ?? user?.society_id ?? 0) || null;
      if (!societyId) {
        return reply.code(200).send({ success: true, data: [] });
      }
      const query = { ...request.query, society_id: societyId };
      if (user?.resident_id) {
        // Self-service account: force-scope to the caller's own unit only.
        query.unit_id = user.unit_id;
      }
      const response = await getAllLeases({ query, logTrace });
      return reply.code(200).send({ success: true, data: response });
    } catch (error) {
      request.log.error({ err: error }, 'Error in getAllLeases handler');
      return reply.code(500).send({ success: false, errors: [error.message || 'Failed to fetch leases'] });
    }
  };
}

module.exports = getAllLeasesHandler;
