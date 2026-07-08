const postCreateAmenities = {
  tags: ["AMENITIES"],
  summary: "Create a new amenity",
  body: {
    type: "object",
    required: ["society_id", "name"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      name: { type: "string", minLength: 1, maxLength: 150 },
      description: { type: "string" },
      is_active: { type: "boolean", default: true }
    }
  },
  response: {
    201: {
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

module.exports = postCreateAmenities;
