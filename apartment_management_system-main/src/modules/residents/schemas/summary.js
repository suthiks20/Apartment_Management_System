const getResidentsSummary = {
  tags: ["RESIDENTS"],
  summary: "Get resident counts summary",
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        total_active:  { type: "number" },
        total_owners:  { type: "number" },
        total_tenants: { type: "number" },
      }
    }
  }
};

module.exports = getResidentsSummary;
