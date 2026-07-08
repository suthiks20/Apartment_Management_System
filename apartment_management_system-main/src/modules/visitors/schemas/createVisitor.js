const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { VISITORS } = require("../commons/constants");

const createVisitor = {
  tags: ["VISITORS"],
  summary: "Create a new visitor entry",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    required: ["visitor_name", "visitor_type"],
    properties: {
      society_id: { type: "integer" },
      unit_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      visitor_name: { type: "string", minLength: 1, maxLength: 150 },
      visitor_mobile: { type: "string", maxLength: 15 },
      visitor_type: {
        type: "string",
        enum: Object.values(VISITORS.TYPE)
      },
      purpose: { type: "string", maxLength: 200 },
      pre_approved: { type: "boolean" },
      vehicle_number: { type: "string", maxLength: 20 },
      photo_url: { type: "string", maxLength: 500 },
      id_proof_type: { type: "string", maxLength: 30 },
      id_proof_number: { type: "string", maxLength: 50 }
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

module.exports = createVisitor;
