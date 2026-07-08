const { mobileAiAssistantHandler, mobileResidentChatbotHandler } = require('./controller');
const { postMobileAiAssistant, postMobileResidentChatbot } = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'POST',
    url: '/ask',
    schema: postMobileAiAssistant,
    handler: mobileAiAssistantHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '/chat',
    schema: postMobileResidentChatbot,
    handler: mobileResidentChatbotHandler(fastify),
  });
};
