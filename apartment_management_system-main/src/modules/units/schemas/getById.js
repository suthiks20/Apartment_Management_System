const getUnitsById = {
  tags: ["UNITS"],
  summary: "Get a unit by ID",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        unit_id: { type: "integer" },
        society_id: { type: "integer" },
        block_id: { type: "integer", nullable: true },
        unit_number: { type: "string" },
        floor_number: { type: "integer", nullable: true },
        unit_type: { type: "string" },
        ownership_type: { type: "string" },
        is_active: { type: "boolean" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = getUnitsById;
