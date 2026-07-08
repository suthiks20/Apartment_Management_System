const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");

const revokeInvite = {
  tags: ["VISITORS"],
  summary: "Revoke a visitor invite",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      revoke_reason: { type: "string", maxLength: 500 }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "object", additionalProperties: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = revokeInvite;
