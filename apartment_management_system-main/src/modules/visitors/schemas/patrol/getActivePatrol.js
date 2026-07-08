const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Get active patrol session for the logged-in guard", security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: ["object", "null"], additionalProperties: true }
      }
    },
    ...errorSchemas
  }
};
