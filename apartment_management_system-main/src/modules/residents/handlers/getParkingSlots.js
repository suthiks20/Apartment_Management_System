'use strict';

const getParkingSlotsService = require('../services/getParkingSlots');

function getParkingSlotsHandler(fastify) {
  const getParkingSlots = getParkingSlotsService(fastify);

  return async (request, reply) => {
    try {
      const result = await getParkingSlots(request);
      return reply.code(200).send(result);
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ success: false, message: error.message });
    }
  };
}

module.exports = getParkingSlotsHandler;
