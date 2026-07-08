const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { DELIVERY_ENTRIES } = require("../commons/constants");

const createDelivery = {
  tags: ["VISITORS"],
  summary: "Create a delivery entry",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    required: ["delivery_type", "unit_id", "resident_id"],
    properties: {
      unit_id: { type: "integer" },
      society_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      delivery_type: { type: "string", enum: Object.values(DELIVERY_ENTRIES.TYPE) },
      delivery_from: { type: "string", maxLength: 150 },
      tracking_number: { type: "string", maxLength: 100 },
      delivered_by_name: { type: "string", maxLength: 100 },
      delivered_by_mobile: { type: "string", maxLength: 15 },
      vehicle_number: { type: "string", maxLength: 20 },
      photo_url: { type: "string", maxLength: 500 },
      delivery_notes: { type: "string" }
    }
  },
  response: {
    201: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "object", additionalProperties: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = createDelivery;
