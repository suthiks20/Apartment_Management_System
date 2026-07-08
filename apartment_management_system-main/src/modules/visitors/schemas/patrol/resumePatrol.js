const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Resume a paused patrol session", security: [{ bearerAuth: [] }],
  params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, message: { type: "string" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
