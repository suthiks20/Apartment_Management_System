const putUpdateAssets = {
  tags: ["ASSETS"],
  summary: "Update an asset record",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: true,
    properties: {
      asset_name: { type: "string", minLength: 1, maxLength: 150 },
      asset_type: { type: "string", minLength: 1, maxLength: 50 },
      status: { type: "string", enum: ["operational", "under_maintenance", "retired"] },
      next_service_date: { type: "string", format: "date" }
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

module.exports = putUpdateAssets;
