const CustomError = require('../../../app/errorHandler/CustomError');
const rolesRepo = require('../repository/roles');

function getRoleUsersService(fastify) {
  const { findRoleById, findUsersByRoleId } = rolesRepo(fastify);

  return async ({ id, societyId, logTrace }) => {
    fastify.log.info({ message: 'getRoleUsers service', logTrace });
    const knex = await fastify.knex;

    const role = await findRoleById.call(knex, { id, logTrace });
    if (!role) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }

    const users = await findUsersByRoleId.call(knex, { role_id: id, societyId: societyId ?? null, logTrace });
    return { role: { id: role.id, name: role.name }, users };
  };
}

module.exports = getRoleUsersService;
