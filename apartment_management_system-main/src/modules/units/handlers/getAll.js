const getAllUnitsService = require("../services/getAll");

function getAllUnitsHandler(fastify) {

  const getAllUnits = getAllUnitsService(fastify);

  return async (request, reply) => {
    try {
      const q = request.query || {};

      const societyId = q.society_id && !isNaN(Number(q.society_id))
        ? parseInt(q.society_id, 10)
        : null;

      const blockId = q.block_id && !isNaN(Number(q.block_id))
        ? parseInt(q.block_id, 10)
        : null;

      const page = Math.max(1, parseInt(q.page || "1", 10) || 1);
      const pageSize = Math.max(1, parseInt(q.page_size || "99999", 10) || 99999);
      const unitType = q.unit_type || null;
      const occupancyStatus = q.occupancy_status || null;
      const search = q.search || null;

      request.log.info({ societyId, blockId, page, pageSize, unitType, occupancyStatus }, "getAllUnits");

      const result = await getAllUnits({
        societyId,
        blockId,
        unitType,
        occupancyStatus,
        search,
        page,
        pageSize,
        user: request.user,
        logTrace: request.logTrace,
      });

      return reply.code(200).send(result);

    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, "getAllUnits handler error");
      return reply.code(500).send({ success: false, error: error.message });
    }
  };
}

module.exports = getAllUnitsHandler;
