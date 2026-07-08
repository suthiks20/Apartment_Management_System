const putUpdateUnits = {
  tags: ["UNITS"],
  summary: "Update a unit record",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string" }
    }
  },
  body: {
    type: "object",
    additionalProperties: true,
    properties: {
      unit_number: { type: "string", minLength: 1, maxLength: 20 },
      floor_number: { type: "integer" },
      unit_type: { type: "string", enum: ["1BHK", "2BHK", "3BHK", "STUDIO"] },
      ownership_type: { type: "string", enum: ["OWNED", "RENTED", "VACANT"] },
      is_active: { type: "boolean" },
      super_built_up: { type: "number" },
      carpet_area: { type: "number" },
      is_commercial: { type: "boolean" },
      parking_slots: { type: "integer" }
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

module.exports = putUpdateUnits;
