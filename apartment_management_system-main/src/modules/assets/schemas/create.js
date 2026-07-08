const postCreateAssets = {
  tags: ["ASSETS"],
  summary: "Create a new asset",
  body: {
    type: "object",
    required: ["society_id", "asset_name", "asset_type"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      asset_name: { type: "string", minLength: 1, maxLength: 150 },
      asset_type: { type: "string", minLength: 1, maxLength: 50 },
      status: { type: "string", enum: ["operational", "under_maintenance", "retired"], default: "operational" },
      next_service_date: { type: "string", format: "date" }
    }
  },
  response: {
    201: {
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

module.exports = postCreateAssets;
