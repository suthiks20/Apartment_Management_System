const getComplianceById = {
  tags: ["COMPLIANCE"],
  summary: "Get a compliance document by ID",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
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

module.exports = getComplianceById;
