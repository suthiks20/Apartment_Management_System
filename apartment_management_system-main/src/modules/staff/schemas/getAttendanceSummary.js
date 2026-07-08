const getAttendanceSummary = {
  tags: ["STAFF"],
  summary: "Get staff attendance summary counts",
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
      date_from: { type: "string", format: "date" },
      date_to: { type: "string", format: "date" }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        total_staff: { type: "integer" },
        present: { type: "integer" },
        late: { type: "integer" },
        absent: { type: "integer" },
        records: { type: "integer" }
      }
    }
  }
};

module.exports = getAttendanceSummary;
