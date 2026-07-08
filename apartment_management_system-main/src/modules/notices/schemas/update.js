const putUpdateNotices = {
  tags: ["NOTICES"],
  summary: "Update a notice record",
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
      description: { type: "string", minLength: 1 },
      notice_type: { type: "string", enum: ["GENERAL", "EMERGENCY", "MAINTENANCE"] }
    }
  },
  response: {
    200: {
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

module.exports = putUpdateNotices;
