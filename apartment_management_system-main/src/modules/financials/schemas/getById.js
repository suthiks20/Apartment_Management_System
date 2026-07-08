const getFinancialsById = {
  tags: ["FINANCIALS"],
  summary: "Get financials by ID",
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
        created_at: { type: "string" }
        // TODO: add more response fields
      }
    }
  }
};

module.exports = getFinancialsById;
