const postCreateMeetings = {
  tags: ["MEETINGS"],
  summary: "Create a new meeting",
  body: {
    type: "object",
    required: ["society_id", "title", "scheduled_at"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      title: { type: "string", minLength: 1, maxLength: 255 },
      meeting_type: { type: "string", enum: ["AGM", "EGM", "COMMITTEE"], default: "AGM" },
      scheduled_at: { type: "string", format: "date-time" },
      status: { type: "string", enum: ["scheduled", "in_progress", "completed", "cancelled"], default: "scheduled" }
    }
  },
  response: {
    201: {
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

module.exports = postCreateMeetings;
