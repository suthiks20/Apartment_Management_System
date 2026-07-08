const getAllCompliance = {
  tags: ["COMPLIANCE"],
  summary: "Get all compliance document records",
  querystring: {
    type: "object",
    additionalProperties: true,
    properties: {
      society_id: { type: "integer" },
      page: { type: "integer", minimum: 1 },
      limit: { type: "integer", minimum: 1 },
      offset: { type: "integer", minimum: 0 },
      search: { type: "string" }
    }
  },
  response: {
    200: {
      type: "array",
      items: {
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
  }
};

module.exports = getAllCompliance;
