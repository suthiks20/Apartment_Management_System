const postCreateCompliance = {
  tags: ["COMPLIANCE"],
  summary: "Create a new compliance document",
  body: {
    type: "object",
    required: ["society_id", "document_name", "document_type"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      document_name: { type: "string", minLength: 1, maxLength: 255 },
      document_type: { type: "string", enum: ["REGISTRATION", "LICENSE", "NOC", "AUDIT"], maxLength: 80 },
      expiry_date: { type: "string", format: "date" },
      storage_url: { type: "string", maxLength: 500 },
      status: { type: "string", enum: ["valid", "expiring_soon", "expired"], default: "valid" }
    }
  },
  response: {
    201: {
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

module.exports = postCreateCompliance;
