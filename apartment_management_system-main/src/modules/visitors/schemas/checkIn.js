const { errorSchemas } = require("../../../app/commons/schemas/errorSchemas");

const checkIn = {
  tags: ["VISITORS"],
  summary: "Check in a visitor (OTP or QR token)",
  security: [{ bearerAuth: [] }],
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      otp: { type: "string", minLength: 6, maxLength: 6 },
      qr_token: { type: "string", maxLength: 512 },
      society_id: { type: "integer" }
    }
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

module.exports = checkIn;
