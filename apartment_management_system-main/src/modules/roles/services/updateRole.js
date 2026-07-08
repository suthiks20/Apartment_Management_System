const CustomError = require('../../../app/errorHandler/CustomError');
const rolesRepo = require('../repository/roles');
const { ROLES } = require('../commons/constants');

function updateRoleService(fastify) {
  const { findRoleById, updateRoleById } = rolesRepo(fastify);

  return async ({ id, body, logTrace }) => {
    fastify.log.info({ message: 'updateRole service', logTrace });
    const knex = await fastify.knex;

    const existing = await findRoleById.call(knex, { id, logTrace });
    if (!existing) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }
    if (existing.is_system) {
      throw CustomError.create({ httpCode: 403, message: 'Cannot modify system roles', code: 'REQUEST_FORBIDDEN' });
    }

    const input = { [ROLES.COLUMNS.UPDATED_AT]: new Date() };
    if (body.name !== undefined) input[ROLES.COLUMNS.NAME] = body.name;
    if (body.description !== undefined) input[ROLES.COLUMNS.DESCRIPTION] = body.description;
    if (Array.isArray(body.permissions)) input[ROLES.COLUMNS.PERMISSIONS] = JSON.stringify(body.permissions);

    const updated = await updateRoleById.call(knex, { id, input, logTrace });
    return {
      ...updated,
      permissions: typeof updated.permissions === 'string' ? JSON.parse(updated.permissions) : (updated.permissions || [])
    };
  };
}

module.exports = updateRoleService;
