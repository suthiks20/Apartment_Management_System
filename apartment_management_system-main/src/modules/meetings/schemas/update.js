const putUpdateMeetings = {
  tags: ["MEETINGS"],
  summary: "Update a meeting record",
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
      title: { type: "string", minLength: 1, maxLength: 255 },
      meeting_type: { type: "string", enum: ["AGM", "EGM", "COMMITTEE"] },
      scheduled_at: { type: "string", format: "date-time" },
      status: { type: "string", enum: ["scheduled", "in_progress", "completed", "cancelled"] }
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

module.exports = putUpdateMeetings;
