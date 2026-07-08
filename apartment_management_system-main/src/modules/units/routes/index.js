const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async function (fastify) {

const { getSlots, createSlot, updateSlot, deleteSlot, recomputeOccupancy, getSlotDetail } = handlers.parking(fastify);

// ── PARKING SLOTS ────────────────────────────────────────────────────────────

fastify.route({
  method: 'GET',  url: '/parking-slots',
  schema: {
    tags: ['PARKING'],
    querystring: {
      type: 'object',
      properties: {
        society_id:     { type: 'integer' },
        block_id:       { type: 'integer' },
        parking_status: { type: 'string' },
        page:           { type: 'integer' },
        page_size:      { type: 'integer' },
        search:         { type: 'string' },
      },
    },
  },
  handler: getSlots,
});

fastify.route({
  method: 'POST', url: '/parking-slots',
  schema: { tags: ['PARKING'], body: { type: 'object', additionalProperties: true } },
  handler: createSlot,
});

fastify.route({
  method: 'PUT',  url: '/parking-slots/:id',
  schema: { tags: ['PARKING'], body: { type: 'object', additionalProperties: true } },
  handler: updateSlot,
});

fastify.route({
  method: 'DELETE', url: '/parking-slots/:id',
  schema: { tags: ['PARKING'] },
  handler: deleteSlot,
});

fastify.route({
  method: 'GET', url: '/parking-slots/:id',
  schema: {
    tags: ['PARKING'],
    params: { type: 'object', properties: { id: { type: 'string' } } },
    response: { 200: { type: 'object', additionalProperties: true } },
  },
  handler: getSlotDetail,
});

// ── RECOMPUTE OCCUPANCY ──────────────────────────────────────────────────────

fastify.route({
  method: 'POST', url: '/units/recompute-occupancy',
  schema: { tags: ['UNITS'], body: { type: 'object', additionalProperties: true } },
  handler: recomputeOccupancy,
});

// IMPORTANT:
// static routes first

fastify.route({
method: "GET",
url: "/units/summary",
schema: schemas.getUnitsSummary,
handler: handlers.summary(fastify)
});

fastify.route({
method: "GET",
url: "/units/heatmap",
schema: {
tags: ["UNITS"],
summary: "Occupancy heatmap",
querystring: {
type: "object",
properties: {
society_id: { type: "integer" }
}
},
response: {
200: {
type: "object",
additionalProperties: true
}
}
},
handler: handlers.heatmap(fastify)
});

// BLOCKS

fastify.route({
method: "POST",
url: "/blocks",
schema: schemas.postCreateBlock,
handler: handlers.createBlock(fastify)
});

fastify.route({
method: "GET",
url: "/blocks",
schema: schemas.getBlocks,
handler: handlers.getBlocks(fastify)
});

// UNITS

fastify.route({
method: "POST",
url: "/units",
schema: schemas.postCreateUnits,
handler: handlers.create(fastify)
});

fastify.route({
method: "GET",
url: "/units",
schema: schemas.getAllUnits,
handler: handlers.getAll(fastify)
});

fastify.route({
method: "GET",
url: "/units/:id",
schema: schemas.getUnitsById,
handler: handlers.getById(fastify)
});

fastify.route({
method: "PUT",
url: "/units/:id",
schema: schemas.putUpdateUnits,
handler: handlers.update(fastify)
});

fastify.route({
method: "DELETE",
url: "/units/:id",
schema: schemas.deleteUnits,
handler: handlers.del(fastify)
});

// UNIT DETAIL (rich aggregated data for occupancy map)
fastify.route({
method: "GET",
url: "/units/:id/detail",
schema: {
  tags: ["UNITS"],
  summary: "Get rich unit detail with owner, tenant, vehicles, pets, lease, parking",
  params: { type: "object", properties: { id: { type: "string" } } },
  response: { 200: { type: "object", additionalProperties: true } }
},
handler: handlers.detail(fastify)
});

};
