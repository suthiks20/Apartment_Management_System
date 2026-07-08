const putUpdateComplaints = {
  tags: ["COMPLAINTS"],
  summary: "Update a complaints record",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      // TODO: add updatable fields from FRD
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" }
        // TODO: add response fields
      }
    }
  }
};

module.exports = putUpdateComplaints;
