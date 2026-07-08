const getAllAssets = {
  tags: ["ASSETS"],
  summary: "Get all asset records",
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
          asset_name: { type: "string" },
          asset_type: { type: "string" },
          status: { type: "string" },
          next_service_date: { type: "string", nullable: true },
          created_at: { type: "string" },
          updated_at: { type: "string" }
        }
      }
    }
  }
};

module.exports = getAllAssets;
