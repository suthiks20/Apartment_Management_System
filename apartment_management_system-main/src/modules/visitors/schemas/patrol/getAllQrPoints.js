const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "List all QR patrol points", security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
      block_name: { type: "string" },
      is_active: { type: "string", enum: ["true", "false"] },
      search: { type: "string" },
      page: { type: "string" },
      page_size: { type: "string" }
    }
  },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
