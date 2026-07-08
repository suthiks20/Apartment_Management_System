const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Scan logs for a patrol", security: [{ bearerAuth: [] }],
  params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
