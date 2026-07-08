const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");

const createInvite = {
  tags: ["VISITORS"],
  summary: "Create a visitor invite (pre-authorize a visitor)",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    required: ["visitor_name", "visitor_mobile", "expected_date", "unit_id", "resident_id"],
    properties: {
      society_id: { type: "integer" },
      unit_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      visitor_name: { type: "string", minLength: 1, maxLength: 100 },
      visitor_mobile: { type: "string", maxLength: 15 },
      expected_date: { type: "string", format: "date" },
      expected_time: { type: "string" },
      purpose: { type: "string", maxLength: 200 }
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

module.exports = createInvite;
