const getAllStaff = {
  tags: ["STAFF"],
  summary: "Get all staff member records",
  querystring: {
    type: "object",
    additionalProperties: true,
    properties: {
      society_id: { type: "integer" },
      page: { type: "integer", minimum: 1 },
      limit: { type: "integer", minimum: 1 },
      offset: { type: "integer", minimum: 0 },
      search: { type: "string" }
    }
  },
  response: {
    200: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          society_id: { type: "integer" },
          name: { type: "string" },
          role: { type: "string" },
          mobile: { type: "string" },
          is_active: { type: "boolean" },
          created_at: { type: "string" },
          updated_at: { type: "string" }
        }
      }
    }
  }
};

module.exports = getAllStaff;
