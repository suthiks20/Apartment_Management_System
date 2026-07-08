const postCreateStaff = {
  tags: ["STAFF"],
  summary: "Create a new staff member",
  body: {
    type: "object",
    required: ["society_id", "name", "role", "mobile"],
    additionalProperties: false,
    properties: {
      society_id: { type: "integer" },
      name: { type: "string", minLength: 1, maxLength: 150 },
      role: { type: "string", enum: ["SECURITY", "HOUSEKEEPING", "MAINTENANCE", "VENDOR"], maxLength: 50 },
      mobile: { type: "string", minLength: 1, maxLength: 15 },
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
        role: { type: "string" },
        mobile: { type: "string" },
        is_active: { type: "boolean" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = postCreateStaff;
