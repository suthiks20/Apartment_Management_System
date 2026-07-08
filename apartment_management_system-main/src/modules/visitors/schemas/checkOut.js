const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");

const checkOut = {
  tags: ["VISITORS"],
  summary: "Check out a visitor",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" }
    }
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {}
  },
  response: {
    200: {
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

module.exports = checkOut;
