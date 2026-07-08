const getAllUnits = {
tags: ["UNITS"],

summary: "Get all units with block/society and occupancy details",

querystring: {
type: "object",


properties: {
  society_id: {
    type: "integer"
  },

  block_id: {
    type: "integer"
  },

  block_name: {
    type: "string"
  },

  occupancy_status: {
    type: "string",
    enum: ["VACANT", "OWNER_OCCUPIED", "RENTED", "OCCUPIED"]
  },

  unit_type: {
    type: "string"
  },

  is_active: {
    type: "boolean"
  },

  search: {
    type: "string"
  },

  limit: {
    type: "integer",
    minimum: 1,
    default: 100
  },

  offset: {
    type: "integer",
    minimum: 0,
    default: 0
  },

  page: {
    type: "integer",
    minimum: 1,
    default: 1
  },

  page_size: {
    type: "integer",
    minimum: 1,
    default: 100
  }
}


},

response: {
200: {


  type: "object",

  properties: {

    success: {
      type: "boolean"
    },

    data: {

      type: "array",

      items: {

        type: "object",

        properties: {

          unit_id: {
            type: "integer"
          },

          unit_number: {
            type: "string"
          },

          floor_number: {
            type: ["integer", "null"]
          },

          floor: {
            type: ["integer", "null"]
          },

          unit_type: {
            type: ["string", "null"]
          },

          ownership_type: {
            type: ["string", "null"]
          },

          super_built_up: {
            type: ["number", "null"]
          },

          carpet_area: {
            type: ["number", "null"]
          },

          parking_slots: {
            type: ["integer", "null"]
          },

          is_active: {
            type: ["boolean", "null"]
          },

          occupancy_status: {
            type: ["string", "null"]
          },

          occupant_count: {
            type: ["integer", "null"]
          },

          society_id: {
            type: ["integer", "null"]
          },

          block_id: {
            type: ["integer", "null"]
          },

          block_name: {
            type: ["string", "null"]
          },

          society_name: {
            type: ["string", "null"]
          },

          owner_id: {
            type: ["string", "null"]
          },

          owner_name: {
            type: ["string", "null"]
          },

          tenant_id: {
            type: ["string", "null"]
          },

          tenant_name: {
            type: ["string", "null"]
          }

        },

        additionalProperties: true
      }
    },

    pagination: {

      type: "object",

      properties: {

        page: {
          type: "integer"
        },

        page_size: {
          type: "integer"
        },

        total: {
          type: "integer"
        }

      }
    }
  }
}


}
};

module.exports = getAllUnits;
