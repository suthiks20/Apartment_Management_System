const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Patrol history list", security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
      guard_id: { type: "string" },
      status: { type: "string" },
      date_from: { type: "string" },
      date_to: { type: "string" },
      page: { type: "string" },
      page_size: { type: "string" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: "array", items: { type: "object", additionalProperties: true } },
        pagination: {
          type: "object",
          properties: {
            total: { type: "number" },
            page: { type: "number" },
            page_size: { type: "number" },
            total_pages: { type: "number" }
          },
          additionalProperties: false
        }
      }
    },
    ...errorSchemas
  }
};
