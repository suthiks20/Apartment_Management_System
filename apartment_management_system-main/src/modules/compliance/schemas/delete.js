const deleteCompliance = {
  tags: ["COMPLIANCE"],
  summary: "Delete a compliance document record",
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
        document_name: { type: "string" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteCompliance;
