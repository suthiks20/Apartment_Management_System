const getAllResidentsService = require('../services/getAll');

function getAllResidentsHandler(fastify) {

  const getAllResidents =
    getAllResidentsService(fastify);

  return async (request, reply) => {

    try {

      const result = await getAllResidents({
        query: request.query,
        user: request.user,
        logTrace: request.logTrace,
      });

      return reply.code(200).send(result);

    } catch (error) {

      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: error.message,
      });
    }
  };
}

module.exports = getAllResidentsHandler;