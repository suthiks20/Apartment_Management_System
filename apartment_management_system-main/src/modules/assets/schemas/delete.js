const deleteAssets = {
  tags: ["ASSETS"],
  summary: "Delete an asset record",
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
        asset_name: { type: "string" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteAssets;
