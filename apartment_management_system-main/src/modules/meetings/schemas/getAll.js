const getAllMeetings = {
  tags: ["MEETINGS"],
  summary: "Get all meeting records",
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
          title: { type: "string" },
          meeting_type: { type: "string" },
          scheduled_at: { type: "string" },
          status: { type: "string" },
          created_at: { type: "string" },
          updated_at: { type: "string" }
        }
      }
    }
  }
};

module.exports = getAllMeetings;
