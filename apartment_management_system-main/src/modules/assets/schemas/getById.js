const getAssetsById = {
  tags: ["ASSETS"],
  summary: "Get an asset by ID",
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
};

module.exports = getAssetsById;
