const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");
const { VISITOR_INVITES } = require("../commons/constants");

const getAllInvites = {
  tags: ["VISITORS"],
  summary: "Get all visitor invites",
  security: [{ bearerAuth: [] }],
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      unit_id: { type: "integer" },
      block_id: { type: "integer" },
      resident_id: { type: "string", format: "uuid" },
      status: { type: "string", enum: Object.values(VISITOR_INVITES.STATUS) },
      expected_date: { type: "string", format: "date" },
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

module.exports = getAllInvites;
