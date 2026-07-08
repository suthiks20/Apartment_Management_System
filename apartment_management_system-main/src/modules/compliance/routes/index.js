const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {

  // DEV MOCK — remove when auth is built
  fastify.addHook('preHandler', async (request) => {
    if (!request.user) {
      request.user = {
        user_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        role: 'ADMIN',
        society_id: 1
      };
    }
  });

  fastify.route({
    method: "POST",
    url: "/compliance",
    schema: schemas.postCreateCompliance,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/compliance",
    schema: schemas.getAllCompliance,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/compliance/:id",
    schema: schemas.getComplianceById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/compliance/:id",
    schema: schemas.putUpdateCompliance,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/compliance/:id",
    schema: schemas.deleteCompliance,
    handler: handlers.del(fastify)
  });
};