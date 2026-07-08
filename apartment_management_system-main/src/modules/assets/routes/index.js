const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {
  fastify.route({
    method: "POST",
    url: "/assets",
    schema: schemas.postCreateAssets,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/assets",
    schema: schemas.getAllAssets,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/assets/:id",
    schema: schemas.getAssetsById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/assets/:id",
    schema: schemas.putUpdateAssets,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/assets/:id",
    schema: schemas.deleteAssets,
    handler: handlers.del(fastify)
  });
};
