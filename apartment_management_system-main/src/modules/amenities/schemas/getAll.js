const getAllAmenities = {
  tags: ["AMENITIES"],
  summary: "Get all amenity records",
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
          description: { type: "string", nullable: true },
          is_active: { type: "boolean" },
          created_at: { type: "string" },
          updated_at: { type: "string" }
        }
      }
    }
  }
};

module.exports = getAllAmenities;
