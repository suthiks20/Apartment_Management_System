const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { VISITORS } = require("../commons/constants");

const getAllVisitors = {
  tags: ["VISITORS"],
  summary: "Get all visitors with filters and pagination",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      unit_id: { type: "integer" },
      block_id: { type: "integer" },
      status: { type: "string", enum: Object.values(VISITORS.STATUS) },
      visitor_type: { type: "string", enum: Object.values(VISITORS.TYPE) },
      visitor_name: { type: "string", maxLength: 150 },
      date_from: { type: "string" },
      date_to: { type: "string" },
      page: { type: "integer", minimum: 1, default: 1 },
      page_size: { type: "integer", minimum: 1, default: 10 }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "array", items: { type: "object", additionalProperties: true } },
        meta: { type: "object", additionalProperties: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = getAllVisitors;
