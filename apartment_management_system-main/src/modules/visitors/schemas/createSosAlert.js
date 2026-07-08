const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { SOS_ALERTS } = require("../commons/constants");

const createSosAlert = {
  tags: ["VISITORS"],
  summary: "Create an SOS alert",
  security: [{ bearerAuth: [] }],
  body: {
    type: "object",
    additionalProperties: false,
    required: ["alert_type", "unit_id", "description"],
    properties: {
      unit_id: { type: "integer" },
      society_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      reported_by: { type: "string", minLength: 1 },
      alert_type: { type: "string", enum: Object.values(SOS_ALERTS.TYPE) },
      description: { type: "string" },
      latitude: { type: "number" },
      longitude: { type: "number" },
      status: {
        type: "string",
        enum: [
          SOS_ALERTS.STATUS.OPEN,
          SOS_ALERTS.STATUS.ACKNOWLEDGED,
          SOS_ALERTS.STATUS.IN_PROGRESS,
          SOS_ALERTS.STATUS.RESOLVED
        ],
        default: SOS_ALERTS.STATUS.OPEN
      }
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

module.exports = createSosAlert;
