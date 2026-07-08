const postCreateResidents = {
  tags: ["RESIDENTS"],
  summary: "Create a new resident",
  body: {
    type: "object",
    required: ["society_id", "full_name", "mobile_primary", "resident_type"],
    additionalProperties: true,
    properties: {
      society_id:          { type: "integer" },
      unit_id:             { type: ["integer", "null"] },
      full_name:           { type: "string", minLength: 2, maxLength: 150 },
      mobile_primary:      { type: "string", minLength: 7, maxLength: 15 },
      email:               { type: ["string", "null"], maxLength: 150 },
      resident_type:       { type: "string", enum: ["OWNER", "TENANT", "FAMILY"] },
      move_in_date:        { type: ["string", "null"] },
      move_out_date:       { type: ["string", "null"] },
      is_active:           { type: "boolean", default: true },
      owner_resident_id:   { type: ["string", "null"] },
      member_count:        { type: ["integer", "null"], default: 1 },
      adults_count:        { type: ["integer", "null"], default: 0 },
      children_count:      { type: ["integer", "null"], default: 0 },
      status:              { type: ["string", "null"] },
      occupancy_category:  { type: ["string", "null"] },
    }
  },
  response: {
    201: {
      type: "object",
      properties: {
        id:            { type: "string" },
        resident_id:   { type: "string" },
        society_id:    { type: "integer" },
        unit_id:       { type: "integer" },
        full_name:     { type: "string" },
        resident_type: { type: "string" },
        mobile_primary: { type: "string" },
        email:         { type: "string", nullable: true },
        move_in_date:  { type: "string" },
        move_out_date: { type: "string", nullable: true },
        is_active:     { type: "boolean" },
        created_at:    { type: "string" },
        updated_at:    { type: "string" },
      }
    }
  }
};

module.exports = postCreateResidents;
