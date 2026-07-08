const putUpdateResidents = {
  tags: ["RESIDENTS"],
  summary: "Update a resident record",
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
      full_name: { type: "string", minLength: 1, maxLength: 150 },
      relationship: { type: "string", enum: ["PRIMARY", "SPOUSE", "CHILD", "PARENT", "DEPENDENT"] },
      resident_type: { type: "string", enum: ["OWNER", "TENANT", "FAMILY"] },
      mobile_primary: { type: "string", maxLength: 15 },
      mobile_secondary: { type: "string", maxLength: 15 },
      email: { type: ["string", "null"], maxLength: 150 },
      move_in_date: { type: ["string", "null"] },
      move_out_date: { type: ["string", "null"] },
      is_active: { type: "boolean" },
      gender: { type: "string", maxLength: 10 },
      date_of_birth: { type: "string", format: "date" },
      id_proof_type: { type: "string", maxLength: 30 },
      id_proof_number: { type: "string", maxLength: 500 },
      profile_photo_url: { type: "string", maxLength: 500 },
      fcm_token: { type: "string", maxLength: 512 }
    }
  },
  response: {
    200: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" },
        society_id: { type: "integer" },
        unit_id: { type: "integer" },
        full_name: { type: "string" },
        relationship: { type: "string" },
        resident_type: { type: "string" },
        mobile_primary: { type: "string" },
        mobile_secondary: { type: "string", nullable: true },
        email: { type: "string", nullable: true },
        move_in_date: { type: "string" },
        move_out_date: { type: "string", nullable: true },
        is_active: { type: "boolean" },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = putUpdateResidents;
