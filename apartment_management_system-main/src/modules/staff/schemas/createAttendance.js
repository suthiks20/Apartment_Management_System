const createAttendance = {
  tags: ["STAFF"],
  summary: "Create a staff attendance record",
  body: {
    type: "object",
    required: ["society_id", "staff_id", "attendance_date", "status"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      staff_id: { type: "string", format: "uuid" },
      attendance_date: { type: "string", format: "date" },
      status: { type: "string", enum: ["PRESENT", "LATE", "ABSENT"] },
      clock_in_at: { type: "string", format: "date-time" },
      clock_out_at: { type: "string", format: "date-time" },
      latitude: { type: "number" },
      longitude: { type: "number" },
      accuracy: { type: "number" },
      notes: { type: "string" }
    }
  },
  response: {
    201: {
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
        updated_at: { type: "string", format: "date-time" }
      }
    }
  }
};

module.exports = createAttendance;
