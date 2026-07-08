const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");

const getVisitorDashboard = {
  tags: ["VISITORS"],
  summary: "Get visitor & gate management dashboard stats",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      date: { type: "string", format: "date" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: {
          type: "object",
          properties: {
            counts: {
              type: "object",
              properties: {
                today_visitor_count: { type: "integer" },
                active_visitors: { type: "integer" },
                pending_visitors: { type: "integer" },
                checked_out_today: { type: "integer" },
                delivery_pending_count: { type: "integer" },
                active_sos_count: { type: "integer" }
              }
            },
            recent_visitors: { type: "array", items: { type: "object", additionalProperties: true } },
            recent_deliveries: { type: "array", items: { type: "object", additionalProperties: true } },
            active_alerts: { type: "array", items: { type: "object", additionalProperties: true } }
          }
        }
      }
    },
    ...errorSchemas
  }
};

module.exports = getVisitorDashboard;
