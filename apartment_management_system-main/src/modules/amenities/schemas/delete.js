const deleteAmenities = {
  tags: ["AMENITIES"],
  summary: "Delete an amenity record",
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
        name: { type: "string" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteAmenities;
