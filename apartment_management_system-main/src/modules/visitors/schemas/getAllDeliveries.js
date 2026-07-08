const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { DELIVERY_ENTRIES } = require("../commons/constants");

const getAllDeliveries = {
  tags: ["VISITORS"],
  summary: "Get all delivery entries",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      unit_id: { type: "integer" },
      block_id: { type: "integer" },
      society_id: { type: "integer" },
      status: { type: "string", enum: Object.values(DELIVERY_ENTRIES.STATUS) },
      delivery_type: { type: "string", enum: Object.values(DELIVERY_ENTRIES.TYPE) },
      date_from: { type: "string", format: "date-time" },
      date_to: { type: "string", format: "date-time" },
      page: { type: "integer", minimum: 1, default: 1 },
      page_size: { type: "integer", minimum: 1, default: 10 }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "array", items: { type: "object", additionalProperties: true } },
        meta: { type: "object", additionalProperties: true }
      }
    },
    ...errorSchemas
  }
};

module.exports = getAllDeliveries;
