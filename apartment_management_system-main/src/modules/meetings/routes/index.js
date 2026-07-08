const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {
  fastify.route({
    method: "POST",
    url: "/meetings",
    schema: schemas.postCreateMeetings,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/meetings",
    schema: schemas.getAllMeetings,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/meetings/:id",
    schema: schemas.getMeetingsById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/meetings/:id",
    schema: schemas.putUpdateMeetings,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/meetings/:id",
    schema: schemas.deleteMeetings,
    handler: handlers.del(fastify)
  });
};
