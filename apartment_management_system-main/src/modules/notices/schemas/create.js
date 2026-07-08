const postCreateNotices = {
  tags: ["NOTICES"],
  summary: "Create a new notice",
  body: {
    type: "object",
    required: ["title", "description"],
    additionalProperties: false,
    properties: {
      title: { type: "string", minLength: 1, maxLength: 255 },
      description: { type: "string", minLength: 1 },
      notice_type: { type: "string", enum: ["GENERAL", "EMERGENCY", "MAINTENANCE"], default: "GENERAL" }
    }
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" },
        title: { type: "string" },
        description: { type: "string" },
        created_by: { type: "string", format: "uuid" },
        notice_type: { type: "string" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = postCreateNotices;
