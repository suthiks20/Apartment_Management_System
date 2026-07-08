const deleteComplaints = {
  tags: ["COMPLAINTS"],
  summary: "Delete a complaints record",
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
        message: { type: "string" }
      }
    }
  }
};

module.exports = deleteComplaints;
