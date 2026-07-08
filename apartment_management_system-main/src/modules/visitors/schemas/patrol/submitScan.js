const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Submit a QR scan", security: [{ bearerAuth: [] }],
  params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } },
  body: { type: "object", required: ["qr_payload"], additionalProperties: false,
    properties: { qr_payload: { type: "string", maxLength: 1000 }, latitude: { type: "number" }, longitude: { type: "number" }, accuracy: { type: "number" }, society_id: { type: "integer" }, device_fingerprint: { type: "string", maxLength: 200 } }
  },
  response: { 200: { type: "object", properties: { success: { type: "boolean" }, message: { type: "string" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
