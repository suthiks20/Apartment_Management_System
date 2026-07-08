const addEmergencyContactService = require('../services/addEmergencyContact');

function addEmergencyContactHandler(fastify) {
  const addEmergencyContact = addEmergencyContactService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await addEmergencyContact({ params, body, logTrace });
    return reply.code(201).send(response);
  };
}

module.exports = addEmergencyContactHandler;
