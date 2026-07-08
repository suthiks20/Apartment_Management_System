const createResidentsService = require("../services/create");

function createResidentsHandler(fastify) {
  const createResidents = createResidentsService(fastify);
  return async (request, reply) => {
    const rawUnitId = request.body.unit_id;
    const body = {
      ...request.body,
      society_id:   Number(request.body.society_id   ?? request.user.society_id),
      unit_id:      rawUnitId != null ? Number(rawUnitId) : null,
      member_count: Number(request.body.member_count  ?? 1),
    };
    const response = await createResidents({ body, logTrace: request.logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = createResidentsHandler;
