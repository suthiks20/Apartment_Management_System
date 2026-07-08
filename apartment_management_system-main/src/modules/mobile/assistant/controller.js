const mobileAssistantService = require('./service');
const { mobileSuccessResponse } = require('../common/response');

function handler(fastify) {
  const { ask } = mobileAssistantService(fastify);

  return async (request, reply) => {
    try {
      const { question, context, conversationHistory, societyName } = request.body;
      const result = await ask({ question, context, conversationHistory, societyName });
      if (result.status !== 200) {
        return reply.code(result.status).send({ error: true, message: result.body.error, code: result.status });
      }
      return reply.code(200).send(mobileSuccessResponse(result.body, 'Response generated successfully'));
    } catch (error) {
      request.log.error({ err: error, logTrace: request.logTrace }, 'Error in mobile assistant handler');
      return reply.code(500).send({ error: true, message: error.message || 'Failed to get assistant response', code: 500 });
    }
  };
}

module.exports = {
  mobileAiAssistantHandler: handler,
  mobileResidentChatbotHandler: handler,
};
