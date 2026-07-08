const askCopilotService = require('../../copilot/services/ask');

/**
 * Mobile AI Assistant (admin) + Resident Chatbot - both are thin wrappers
 * over the same copilot/services/ask.js used by the existing /copilot/ask
 * route. No prompt/business logic is duplicated; society_name is passed
 * through so the same model call works for either persona.
 */
function mobileAssistantService(fastify) {
  const askCopilot = askCopilotService(fastify);

  return {
    ask: ({ question, context, conversationHistory, societyName }) => askCopilot({
      question, context, conversationHistory, societyName,
    }),
  };
}

module.exports = mobileAssistantService;
