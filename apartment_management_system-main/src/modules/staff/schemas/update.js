const putUpdateStaff = {
  tags: ["STAFF"],
  summary: "Update a staff member record",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
    }
  },
  body: {
    type: "object",
    additionalProperties: true,
    properties: {
      name: { type: "string", minLength: 1, maxLength: 150 },
      role: { type: "string", enum: ["SECURITY", "HOUSEKEEPING", "MAINTENANCE", "VENDOR"] },
      mobile: { type: "string", minLength: 1, maxLength: 15 },
      is_active: { type: "boolean" }
    }
  },
  response: {
    200: {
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

module.exports = putUpdateStaff;
