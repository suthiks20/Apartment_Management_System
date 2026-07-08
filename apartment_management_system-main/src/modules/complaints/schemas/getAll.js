const getAllComplaints = {
  tags: ["COMPLAINTS"],
  summary: "Get all complaints records",
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: { type: "array", items: { type: "object", additionalProperties: true } },
        pagination: { type: "object", additionalProperties: true }
      }
    }
  }
};

module.exports = getAllComplaints;
