const putUpdateAmenities = {
  tags: ["AMENITIES"],
  summary: "Update an amenity record",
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
      name: { type: "string", minLength: 1, maxLength: 150 },
      description: { type: "string" },
      is_active: { type: "boolean" }
    }
  },
  response: {
    200: {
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
};

module.exports = putUpdateAmenities;
