const schemas  = require('../schemas');
const handlers = require('../handlers');

/**
 * Auth module routes.
 * Public routes: POST /auth/login, POST /auth/refresh
 * All others require a valid Bearer token (enforced via global onRequest hook in index.js).
 *
 * Bug 4 fix: added GET /auth/me so the frontend can restore the session on
 * page load and after token refresh without knowing the user's ID up front.
 */
module.exports = async fastify => {
  fastify.route({ method: 'POST', url: '/auth/register',        schema: schemas.postRegister,     handler: handlers.register(fastify) });
  fastify.route({ method: 'POST', url: '/auth/login',           schema: schemas.postLogin,         handler: handlers.login(fastify) });
  fastify.route({ method: 'POST', url: '/auth/refresh',         schema: schemas.postRefresh,       handler: handlers.refresh(fastify) });
  fastify.route({ method: 'POST', url: '/auth/logout',          schema: schemas.postLogout,        handler: handlers.logout(fastify) });

  // Bug 4 fix: /auth/me — returns the authenticated user from the JWT
  fastify.route({ method: 'GET',  url: '/auth/me',              schema: schemas.getMe,             handler: handlers.me(fastify) });

  fastify.route({ method: 'GET',  url: '/users',                schema: schemas.getUsers,          handler: handlers.getUsers(fastify) });
  fastify.route({ method: 'GET',  url: '/users/:id',            schema: schemas.getUserById,       handler: handlers.getUserById(fastify) });
  fastify.route({ method: 'PUT',  url: '/users/:id',            schema: schemas.putUpdateUser,     handler: handlers.updateUser(fastify) });
  fastify.route({ method: 'PUT',  url: '/users/:id/deactivate', schema: schemas.putDeactivateUser, handler: handlers.deactivateUser(fastify) });
  fastify.route({ method: 'GET',  url: '/audit-logs',           schema: schemas.getAuditLogs,      handler: handlers.getAuditLogs(fastify) });
};