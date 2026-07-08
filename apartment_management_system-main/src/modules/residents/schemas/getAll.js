const getAllResidents = {
  tags: ["RESIDENTS"],
  summary: "Get all residents with unit/block/society details",
  querystring: {
    type: "object",
    properties: {
      society_id:    { type: "integer" },
      unit_id:       { type: "integer" },
      block_id:      { type: "integer" },
      resident_type: { type: "string", enum: ["OWNER", "TENANT", "FAMILY"] },
      is_active:     { type: "boolean" },
      search:        { type: "string" },
      limit:         { type: "integer", minimum: 1, default: 50 },
      offset:        { type: "integer", minimum: 0, default: 0 },
      page:          { type: "integer", minimum: 1, default: 1 },
      page_size:     { type: "integer", minimum: 1, default: 50 },
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        data: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: true
          }
        }
      }
    }
  }
};

module.exports = getAllResidents;
