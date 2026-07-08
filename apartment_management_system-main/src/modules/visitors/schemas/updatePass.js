const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { VISITOR_PASSES } = require("../commons/constants");

const updatePass = {
  tags: ["VISITORS"],
  summary: "Update a recurring visitor pass",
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
      valid_from: { type: "string", format: "date" },
      valid_until: { type: "string", format: "date" },
      pass_purpose: { type: "string", maxLength: 200 },
      allowed_days: {
        type: "array",
        items: { type: "string", enum: Object.values(VISITOR_PASSES.ALLOWED_DAYS) },
        minItems: 0,
        uniqueItems: true
      },
      allowed_time_from: { type: "string" },
      allowed_time_to: { type: "string" }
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

module.exports = updatePass;
