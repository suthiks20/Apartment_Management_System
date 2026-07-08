const schemas  = require('../schemas');
const handlers = require('../handlers');

module.exports = async fastify => {

// =========================================================
// GLOBAL VEHICLES
// =========================================================

fastify.route({
method: 'GET',
url: '/vehicles',
schema: {
tags: ['VEHICLES'],
querystring: {
type: 'object',
properties: {
  society_id:   { type: 'integer' },
  block_id:     { type: 'integer' },
  unit_id:      { type: 'integer' },
  vehicle_type: { type: 'string' },
  search:       { type: 'string' },
  page:         { type: 'integer' },
  page_size:    { type: 'integer' },
}
},
response: {
200: {
type: 'object',
properties: {
success: { type: 'boolean' },
data: {
type: 'array',
items: {
type: 'object',
additionalProperties: true
}
}
}
}
}
},
handler: handlers.getAllVehicles(fastify)
});

fastify.route({
method: 'POST',
url: '/vehicles',
schema: {
tags: ['VEHICLES'],
body: {
type: 'object',
additionalProperties: true
}
},
handler: handlers.createVehicle(fastify)
});

fastify.route({
method: 'DELETE',
url: '/vehicles/:id',
schema: {
tags: ['VEHICLES'],
params: { type: 'object', properties: { id: { type: 'string' } } }
},
handler: async (request, reply) => {
  const knex = await fastify.knex;
  // Fetch vehicle before deleting so we can restore parking_status
  const vehicle = await knex('vehicles').where({ id: request.params.id }).whereNull('deleted_at').first();
  if (!vehicle) return reply.code(404).send({ success: false, message: 'Vehicle not found' });

  await knex('vehicles').where({ id: request.params.id }).update({ deleted_at: knex.fn.now(), updated_at: knex.fn.now() });

  // Restore the parking slot to AVAILABLE when the vehicle is removed
  if (vehicle.parking_slot && vehicle.society_id) {
    try {
      await knex('parking_slots')
        .where({ society_id: vehicle.society_id, slot_code: vehicle.parking_slot, is_active: true })
        .update({ parking_status: 'AVAILABLE', updated_at: knex.fn.now() });
    } catch { /* non-fatal */ }
  }

  return reply.code(200).send({ success: true });
}
});

// =========================================================
// GLOBAL PETS
// =========================================================

fastify.route({
method: 'GET',
url: '/pets',
schema: {
tags: ['PETS'],
querystring: {
type: 'object',
properties: {
  society_id: { type: 'integer' },
  block_id:   { type: 'integer' },
  unit_id:    { type: 'integer' },
  species:    { type: 'string' },
  search:     { type: 'string' },
  page:       { type: 'integer' },
  page_size:  { type: 'integer' },
}
},
response: {
200: {
type: 'object',
properties: {
success: { type: 'boolean' },
data: {
type: 'array',
items: {
type: 'object',
additionalProperties: true
}
}
}
}
}
},
handler: handlers.getAllPets(fastify)
});

fastify.route({
method: 'POST',
url: '/pets',
schema: {
tags: ['PETS'],
body: {
type: 'object',
additionalProperties: true
}
},
handler: handlers.createPet(fastify)
});

fastify.route({
method: 'DELETE',
url: '/pets/:id',
schema: {
tags: ['PETS'],
params: { type: 'object', properties: { id: { type: 'string' } } }
},
handler: async (request, reply) => {
  const knex = await fastify.knex;
  await knex('pets').where({ id: request.params.id }).update({ deleted_at: knex.fn.now(), updated_at: knex.fn.now() });
  return reply.code(200).send({ success: true });
}
});

// =========================================================
// STATIC ROUTES
// =========================================================

fastify.route({
method: 'GET',
url: '/residents/summary',
schema: schemas.getResidentsSummary,
handler: handlers.summary(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/dashboard',
schema: schemas.getResidentsDashboard,
handler: handlers.dashboard(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/export',
schema: schemas.getResidentsExport,
handler: handlers.exportResidents(fastify)
});

// =========================================================
// LEASES
// =========================================================

fastify.route({
method: 'GET',
url: '/residents/leases',
schema: {
tags: ['LEASES'],
summary: 'Get all lease agreements',


  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer' },
      block_id:   { type: 'integer' },
      unit_id:    { type: 'integer' },
      search:     { type: 'string' },
      status:     { type: 'string' },
      page:       { type: 'integer' },
      page_size:  { type: 'integer' },
    },
  },

  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },

        data: {
          type: 'array',

          items: {
            type: 'object',

            properties: {
              id: { type: 'string' },

              society_id: { type: 'integer' },

              unit_id: { type: 'integer' },

              tenant_name: {
                type: ['string', 'null']
              },

              owner_name: {
                type: ['string', 'null']
              },

              unit_number: {
                type: ['string', 'null']
              },

              block_name: {
                type: ['string', 'null']
              },

              lease_start: {
                type: ['string', 'null']
              },

              lease_end: {
                type: ['string', 'null']
              },

              rent_amount: {
                type: ['number', 'null']
              },

              security_deposit: {
                type: ['number', 'null']
              },

              status: {
                type: ['string', 'null']
              }
            },

            additionalProperties: true
          }
        }
      }
    }
  }
},

handler: handlers.getAllLeases(fastify)


});

fastify.route({
method: 'POST',
url: '/residents/leases',
schema: schemas.postCreateLease,
handler: handlers.createLease(fastify)
});

fastify.route({
method: 'PUT',
url: '/residents/leases/:id',
handler: handlers.updateLease(fastify)
});

// =========================================================
// IMPORTS
// =========================================================

fastify.route({
method: 'POST',
url: '/residents/import',
schema: schemas.postImportPreview,
handler: handlers.importPreview(fastify)
});

fastify.route({
method: 'POST',
url: '/residents/import/confirm',
schema: schemas.postImportConfirm,
handler: handlers.importConfirm(fastify)
});

// =========================================================
// RESIDENTS CRUD
// =========================================================

fastify.route({
method: 'POST',
url: '/residents',
schema: schemas.postCreateResidents,
handler: handlers.create(fastify)
});

fastify.route({
method: 'GET',
url: '/residents',
schema: schemas.getAllResidents,
handler: handlers.getAll(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/inactive-owners',
handler: handlers.getInactiveOwners(fastify)
});

fastify.route({
method: 'POST',
url: '/residents/tenant-with-user',
schema: {
  tags: ['RESIDENTS'],
  summary: 'Atomically create a tenant resident and their auth user account',
  body: {
    type: 'object',
    required: ['owner_resident_id', 'full_name', 'email', 'mobile', 'password', 'role_id'],
    properties: {
      owner_resident_id: { type: 'string' },
      full_name:         { type: 'string' },
      email:             { type: 'string' },
      mobile:            { type: 'string' },
      password:          { type: 'string' },
      move_in_date:      { type: 'string' },
      society_id:        { type: 'integer' },
      role_id:           { type: 'string' },
    },
    additionalProperties: false,
  },
},
handler: handlers.createTenantWithUser(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/parking-slots',
schema: {
  tags: ['PARKING'],
  summary: 'Get available parking slots for a society',
  querystring: {
    type: 'object',
    properties: {
      society_id:     { type: 'integer' },
      block_id:       { type: 'integer' },
      page:           { type: 'integer' },
      page_size:      { type: 'integer' },
      search:         { type: 'string' },
      parking_status: { type: 'string' },
      unit_id:        { type: 'integer' },
    },
  },
},
handler: handlers.getParkingSlots(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/:id',
schema: schemas.getResidentsById,
handler: handlers.getById(fastify)
});

fastify.route({
method: 'PUT',
url: '/residents/:id',
schema: schemas.putUpdateResidents,
handler: handlers.update(fastify)
});

fastify.route({
method: 'DELETE',
url: '/residents/:id',
schema: schemas.deleteResidents,
handler: handlers.del(fastify)
});

// =========================================================
// CHILD RESOURCES
// =========================================================

fastify.route({
method: 'POST',
url: '/residents/:id/emergency-contacts',
schema: schemas.postAddEmergencyContact,
handler: handlers.addEmergencyContact(fastify)
});

fastify.route({
method: 'POST',
url: '/residents/:id/vehicles',
schema: schemas.postAddVehicle,
handler: handlers.addVehicle(fastify)
});

fastify.route({
method: 'POST',
url: '/residents/:id/pets',
schema: schemas.postAddPet,
handler: handlers.addPet(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/:id/tenants',
schema: {
  tags: ['RESIDENTS'],
  summary: "Get the active tenant(s) occupying an owner's unit",
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
},
handler: handlers.getTenantsForOwner(fastify)
});

// =========================================================
// MOVE OUT
// =========================================================

fastify.route({
method: 'PUT',
url: '/residents/:id/move-out',
handler: handlers.moveOut(fastify)
});

// =========================================================
// QR
// =========================================================

fastify.route({
method: 'GET',
url: '/residents/qr/verify',
schema: {
  tags: ['RESIDENTS'],
  querystring: {
    type: 'object',
    required: ['token'],
    properties: {
      token: { type: 'string' },
    },
  },
},
handler: handlers.verifyResidentQR(fastify)
});

fastify.route({
method: 'GET',
url: '/residents/:id/qr',
handler: handlers.getQR(fastify)
});

// =========================================================
// TIMELINE
// =========================================================

fastify.route({
method: 'GET',
url: '/residents/:id/timeline',
handler: handlers.timeline(fastify)
});

};