const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Get patrol session details", security: [{ bearerAuth: [] }],
  params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
