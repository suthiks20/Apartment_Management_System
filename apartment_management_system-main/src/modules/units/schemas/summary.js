const getUnitsSummary = {
  tags: ["UNITS"],
  summary: "Get unit count summary by occupancy status",
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        total_units:    { type: "number" },
        vacant:         { type: "number" },
        owner_occupied: { type: "number" },
        rented:         { type: "number" },
      }
    }
  }
};

module.exports = getUnitsSummary;
