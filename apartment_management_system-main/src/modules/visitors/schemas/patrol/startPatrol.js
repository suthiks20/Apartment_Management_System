const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Start a patrol session", security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" }
    }
  },
  response: { 201: { type: "object", properties: { success: { type: "boolean" }, message: { type: "string" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
