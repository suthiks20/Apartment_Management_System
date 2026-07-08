const postCreateUnits = {
  tags: ["UNITS"],
  summary: "Create a new unit",
  body: {
    type: "object",
    required: ["society_id", "unit_number", "unit_type"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      block_id: { type: "integer" },
      unit_number: { type: "string", minLength: 1, maxLength: 20 },
      floor_number: { type: "integer" },
      unit_type: { type: "string", enum: ["1BHK", "2BHK", "3BHK", "STUDIO"] },
      ownership_type: { type: "string", enum: ["OWNED", "RENTED", "VACANT"], default: "OWNED" },
      is_active: { type: "boolean", default: true },
      super_built_up: { type: "number" },
      carpet_area: { type: "number" },
      is_commercial: { type: "boolean", default: false },
      parking_slots: { type: "integer", default: 0 }
    }
  },
  response: {
    201: {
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

module.exports = postCreateUnits;
