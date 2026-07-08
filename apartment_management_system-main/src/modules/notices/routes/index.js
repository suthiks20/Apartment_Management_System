const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {
  fastify.route({
    method: "POST",
    url: "/notices",
    schema: schemas.postCreateNotices,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/notices",
    schema: schemas.getAllNotices,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/notices/:id",
    schema: schemas.getNoticesById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/notices/:id",
    schema: schemas.putUpdateNotices,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/notices/:id",
    schema: schemas.deleteNotices,
    handler: handlers.del(fastify)
  });
};
