const schemas = require('../schemas');
const handlers = require('../handlers');

module.exports = async fastify => {
  fastify.route({ method: 'GET',    url: '/roles',             schema: schemas.listRoles,      handler: handlers.listRoles(fastify) });
  fastify.route({ method: 'POST',   url: '/roles',             schema: schemas.createRole,     handler: handlers.createRole(fastify) });
  fastify.route({ method: 'PUT',    url: '/roles/:id',         schema: schemas.updateRole,     handler: handlers.updateRole(fastify) });
  fastify.route({ method: 'DELETE', url: '/roles/:id',         schema: schemas.deleteRole,     handler: handlers.deleteRole(fastify) });
  fastify.route({ method: 'GET',    url: '/roles/:id/users',   schema: schemas.getRoleUsers,   handler: handlers.getRoleUsers(fastify) });
  fastify.route({ method: 'POST',   url: '/roles/:id/users',   schema: schemas.createRoleUser, handler: handlers.createRoleUser(fastify) });
};
