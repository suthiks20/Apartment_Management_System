const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {
  fastify.route({
    method: "POST",
    url: "/amenities",
    schema: schemas.postCreateAmenities,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/amenities",
    schema: schemas.getAllAmenities,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/amenities/:id",
    schema: schemas.getAmenitiesById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/amenities/:id",
    schema: schemas.putUpdateAmenities,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/amenities/:id",
    schema: schemas.deleteAmenities,
    handler: handlers.del(fastify)
  });
};
