// TODO: Define required fields and types for creating a visitors record.
// Reference the FRD for field-level validation rules.

const postCreateVisitors = {
  tags: ["VISITORS"],
  summary: "Create a new visitors",
  body: {
    type: "object",
    required: [], // TODO: add required field names
    additionalProperties: false,
    properties: {
      // TODO: add field definitions from FRD
      // example: title: { type: "string", minLength: 3, maxLength: 255 }
    }
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" },
        created_at: { type: "string" }
        // TODO: add response fields
      }
    }
  }
};

module.exports = postCreateVisitors;
