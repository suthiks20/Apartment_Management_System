const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "List fraud flags", security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
      is_reviewed: { type: "string", enum: ["true", "false"] },
      page: { type: "string" },
      page_size: { type: "string" }
    }
  },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
