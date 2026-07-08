const CustomError = require('../../../app/errorHandler/CustomError');
const rolesRepo = require('../repository/roles');
const { ROLES } = require('../commons/constants');

function createRoleService(fastify) {
  const { findRoleByName, createRole } = rolesRepo(fastify);

  return async ({ body, callerId, logTrace }) => {
    fastify.log.info({ message: 'createRole service', logTrace });
    const knex = await fastify.knex;

    const existing = await findRoleByName.call(knex, { name: body.name, logTrace });
    if (existing) {
      throw CustomError.create({ httpCode: 409, message: `Role "${body.name}" already exists`, code: 'CONFLICT' });
    }

    const permissions = Array.isArray(body.permissions) ? body.permissions : [];

    const role = await createRole.call(knex, {
      input: {
        [ROLES.COLUMNS.NAME]: body.name,
        [ROLES.COLUMNS.DESCRIPTION]: body.description || null,
        [ROLES.COLUMNS.PERMISSIONS]: JSON.stringify(permissions),
        [ROLES.COLUMNS.IS_SYSTEM]: false,
        [ROLES.COLUMNS.CREATED_BY]: callerId || null
      },
      logTrace
    });

    return {
      ...role,
      permissions: typeof role.permissions === 'string' ? JSON.parse(role.permissions) : (role.permissions || [])
    };
  };
}

module.exports = createRoleService;
