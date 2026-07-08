const getNoticesById = {
  tags: ["NOTICES"],
  summary: "Get a notice by ID",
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
        description: { type: "string" },
        created_by: { type: "string", format: "uuid" },
        notice_type: { type: "string" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = getNoticesById;
