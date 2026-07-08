const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { VISITOR_PASSES } = require("../commons/constants");

const createRecurringPass = {
  tags: ["VISITORS"],
  summary: "Create a recurring visitor pass",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    required: ["visitor_name", "unit_id", "resident_id", "valid_from", "valid_until"],
    properties: {
      unit_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      visitor_name: { type: "string", minLength: 1, maxLength: 150 },
      visitor_mobile: { type: "string", maxLength: 15 },
      valid_from: { type: "string", format: "date" },
      valid_until: { type: "string", format: "date" },
      allowed_days: {
        type: "array",
        items: { type: "string", enum: Object.values(VISITOR_PASSES.ALLOWED_DAYS) },
        minItems: 0,
        uniqueItems: true
      },
      allowed_time_from: { type: "string" },
      allowed_time_to: { type: "string" },
      pass_purpose: { type: "string", maxLength: 200 }
    }
  },
  response: {
    201: {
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

module.exports = createRecurringPass;
