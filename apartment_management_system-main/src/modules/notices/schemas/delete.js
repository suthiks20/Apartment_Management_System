const deleteNotices = {
  tags: ["NOTICES"],
  summary: "Delete a notice record",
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

module.exports = deleteNotices;
