const putUpdateCompliance = {
  tags: ["COMPLIANCE"],
  summary: "Update a compliance document record",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: true,
    properties: {
      document_name: { type: "string", minLength: 1, maxLength: 255 },
      document_type: { type: "string", enum: ["REGISTRATION", "LICENSE", "NOC", "AUDIT"] },
      expiry_date: { type: "string", format: "date" },
      storage_url: { type: "string", maxLength: 500 },
      status: { type: "string", enum: ["valid", "expiring_soon", "expired"] }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" },
        society_id: { type: "integer" },
        document_name: { type: "string" },
        document_type: { type: "string" },
        expiry_date: { type: "string", nullable: true },
        storage_url: { type: "string", nullable: true },
        status: { type: "string" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = putUpdateCompliance;
