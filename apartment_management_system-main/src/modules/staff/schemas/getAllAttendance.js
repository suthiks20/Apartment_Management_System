const getAllAttendance = {
  tags: ["STAFF"],
  summary: "Get staff attendance entries",
  querystring: {
    type: "object",
    properties: {
      society_id: { type: "integer" },
      status: { type: "string", enum: ["PRESENT", "LATE", "ABSENT"] },
      search: { type: "string" },
      date_from: { type: "string", format: "date" },
      date_to: { type: "string", format: "date" },
      page: { type: "integer", minimum: 1 },
      page_size: { type: "integer", minimum: 1 }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        data: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              staff_id: { type: "string", format: "uuid" },
              society_id: { type: "integer" },
              attendance_date: { type: "string", format: "date" },
              status: { type: "string" },
              clock_in_at: { type: "string", format: "date-time" },
              clock_out_at: { type: "string", format: "date-time" },
              latitude: { type: "number" },
              longitude: { type: "number" },
              accuracy: { type: "number" },
              notes: { type: "string" },
              created_at: { type: "string", format: "date-time" },
              updated_at: { type: "string", format: "date-time" },
              name: { type: "string" },
              role: { type: "string" },
              mobile: { type: "string" }
            }
          }
        },
        total: { type: "integer" },
        page: { type: "integer" },
        page_size: { type: "integer" }
      }
    }
  }
};

module.exports = getAllAttendance;
