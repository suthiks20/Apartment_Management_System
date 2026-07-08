const deleteResidents = {
  tags: ["RESIDENTS"],
  summary: "Delete (soft) a resident record",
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
        full_name: { type: "string" },
        is_active: { type: "boolean" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteResidents;
