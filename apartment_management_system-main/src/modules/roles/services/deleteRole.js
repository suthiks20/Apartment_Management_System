const CustomError = require('../../../app/errorHandler/CustomError');
const rolesRepo = require('../repository/roles');

function deleteRoleService(fastify) {
  const { findRoleById, deleteRoleById } = rolesRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: 'deleteRole service', logTrace });
    const knex = await fastify.knex;

    const existing = await findRoleById.call(knex, { id, logTrace });
    if (!existing) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }
    if (existing.is_system) {
      throw CustomError.create({ httpCode: 403, message: 'Cannot delete system roles', code: 'REQUEST_FORBIDDEN' });
    }

    const result = await deleteRoleById.call(knex, { id, logTrace });
    if (result && result.error === 'ROLE_IN_USE') {
      throw CustomError.create({ httpCode: 409, message: `Cannot delete role: ${result.count} user(s) assigned to it`, code: 'CONFLICT' });
    }

    return { message: 'Role deleted successfully' };
  };
}

module.exports = deleteRoleService;
