const getMeetingsById = {
  tags: ["MEETINGS"],
  summary: "Get a meeting by ID",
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
        title: { type: "string" },
        meeting_type: { type: "string" },
        scheduled_at: { type: "string" },
        status: { type: "string" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = getMeetingsById;
