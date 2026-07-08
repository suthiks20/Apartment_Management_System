const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { SOS_ALERTS } = require("../commons/constants");

const resolveSosAlert = {
  tags: ["VISITORS"],
  summary: "Acknowledge or resolve an SOS alert",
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
    required: ["status"],
    properties: {
      status: {
        type: "string",
        enum: [SOS_ALERTS.STATUS.ACKNOWLEDGED, SOS_ALERTS.STATUS.RESOLVED]
      },
      resolution_notes: { type: "string" },
      society_id: { type: "integer" }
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

module.exports = resolveSosAlert;
