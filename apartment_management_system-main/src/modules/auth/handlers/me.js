const authRepo = require('../repository/auth');
const CustomError = require('../../../app/errorHandler/CustomError');

/**
 * Handler for GET /auth/me
 * Returns the currently authenticated user based on the JWT in the request.
 * The JWT hook in index.js populates request.user before this runs.
 */
function meHandler(fastify) {
  const { findUserById } = authRepo(fastify);

  return async (request, reply) => {
    const { logTrace } = request;
    const knex = await fastify.knex;

    const user = await findUserById.call(knex, {
      id: request.user.user_id,
      logTrace,
    });

    if (!user) {
      throw CustomError.create({
        httpCode: 404,
        message: 'User not found',
        code: 'NOT_FOUND',
      });
    }

    // Resolve permissions from dynamic role
    let resolvedPermissions = [];
    if (user.role === 'SUPER_ADMIN') {
      resolvedPermissions = ['*'];
    } else if (user.role_id) {
      try {
        const roleRow = await knex('roles').where({ id: user.role_id }).first();
        if (roleRow) {
          resolvedPermissions = typeof roleRow.permissions === 'string'
            ? JSON.parse(roleRow.permissions)
            : (roleRow.permissions || []);
        }
      } catch (_) { /* fallback */ }
    }
    if (!resolvedPermissions.length && user.permissions) {
      resolvedPermissions = typeof user.permissions === 'string'
        ? JSON.parse(user.permissions)
        : (user.permissions || []);
    }

    return reply.code(200).send({ data: { ...user, permissions: resolvedPermissions } });
  };
}

module.exports = meHandler;