const deleteMeetings = {
  tags: ["MEETINGS"],
  summary: "Delete a meeting record",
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
        title: { type: "string" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteMeetings;
