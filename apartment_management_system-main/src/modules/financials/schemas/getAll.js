const getAllFinancials = {
  tags: ["FINANCIALS"],
  summary: "Get all financials records",
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          created_at: { type: "string" }
          // TODO: add more response fields
        }
      }
    }
  }
};

module.exports = getAllFinancials;
