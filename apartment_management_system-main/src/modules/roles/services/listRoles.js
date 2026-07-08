const rolesRepo = require('../repository/roles');

function listRolesService(fastify) {
  const { findAllRoles } = rolesRepo(fastify);

  return async ({ societyId, logTrace }) => {
    fastify.log.info({ message: 'listRoles service', logTrace });
    const knex = await fastify.knex;
    const roles = await findAllRoles.call(knex, { societyId: societyId ?? null, logTrace });
    return roles.map(r => ({
      ...r,
      permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : (r.permissions || [])
    }));
  };
}

module.exports = listRolesService;
