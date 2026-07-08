const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const bodySchema = {
  type: 'object',
  required: ['question', 'context'],
  properties: {
    question: { type: 'string', maxLength: 500 },
    context: { type: 'string', maxLength: 100000 },
    conversationHistory: { type: 'string', maxLength: 5000, default: '' },
    societyName: { type: 'string', maxLength: 100, default: 'the society' },
  },
};

function buildSchema(summary, description) {
  return {
    tags: ['MOBILE'],
    summary,
    description,
    security: [{ bearerAuth: [] }],
    body: bodySchema,
    response: {
      200: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'object', properties: { answer: { type: 'string' } } },
        },
      },
      ...errorSchemas,
    },
  };
}

const postMobileAiAssistant = buildSchema(
  'AI Assistant (admin)',
  'Reuses copilot/services/ask.js (same as the existing /copilot/ask route) - no prompt/business logic duplicated.',
);

const postMobileResidentChatbot = buildSchema(
  'Resident Chatbot',
  'Same underlying copilot/services/ask.js as AI Assistant, scoped by the caller-supplied context.',
);

module.exports = { postMobileAiAssistant, postMobileResidentChatbot };
