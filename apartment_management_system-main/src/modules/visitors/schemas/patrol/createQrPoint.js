const { errorSchemas } = require("../../../../app/commons/schemas/errorSchemas");
module.exports = {
  tags: ["PATROL"], summary: "Create a QR patrol point", security: [{ bearerAuth: [] }],
  body: { type: "object", required: ["block_name", "floor_number", "label", "latitude", "longitude"], additionalProperties: false,
    properties: { society_id: { type: "integer" }, block_name: { type: "string", maxLength: 100 }, floor_number: { type: "integer" }, label: { type: "string", maxLength: 150 }, latitude: { type: ["number", "null"] }, longitude: { type: ["number", "null"] }, allowed_radius_meters: { type: "integer", minimum: 5, maximum: 500 } }
  },
  response: { 201: { type: "object", properties: { success: { type: "boolean" }, message: { type: "string" }, data: { type: "object", additionalProperties: true } } }, ...errorSchemas }
};
