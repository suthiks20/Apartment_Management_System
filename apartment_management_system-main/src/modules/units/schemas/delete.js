const deleteUnits = {
  tags: ["UNITS"],
  summary: "Delete a unit record",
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
        unit_number: { type: "string" },
        created_at: { type: "string" }
      }
    }
  }
};

module.exports = deleteUnits;
