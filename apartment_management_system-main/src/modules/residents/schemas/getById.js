const getResidentsById = {
  tags: ["RESIDENTS"],
  summary: "Get a resident by ID",
  params: {
    type: "object",
    required: ["id"],
    properties: {
      id: { type: "string", format: "uuid" }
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
        gender: { type: "string", nullable: true },
        date_of_birth: { type: "string", nullable: true },
        id_proof_type: { type: "string", nullable: true },
        id_proof_number: { type: "string", nullable: true },
        profile_photo_url: { type: "string", nullable: true },
        created_at: { type: "string" },
        updated_at: { type: "string" }
      }
    }
  }
};

module.exports = getResidentsById;
