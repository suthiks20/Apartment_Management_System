const { logQuery } = require('../../../app/commons/helpers');
const { ROLES } = require('../commons/constants');

function rolesRepo(fastify) {
  async function findAllRoles({ societyId, logTrace }) {
    const knex = this;
    let query = knex(ROLES.NAME)
      .select('*')
      .orderBy(ROLES.COLUMNS.CREATED_AT, 'asc');
    if (societyId) {
      query = query.where(function () {
        // Show roles that belong to this society OR global roles (society_id IS NULL)
        this.where({ [ROLES.COLUMNS.SOCIETY_ID]: societyId }).orWhereNull(ROLES.COLUMNS.SOCIETY_ID);
      });
    }
    logQuery({ logger: fastify.log, query, context: 'Find All Roles', logTrace });
    return query;
  }

  async function findRoleById({ id, logTrace }) {
    const knex = this;
    const query = knex(ROLES.NAME)
      .where({ [ROLES.COLUMNS.ID]: id })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Role By Id', logTrace });
    return query;
  }

  async function findRoleByName({ name, logTrace }) {
    const knex = this;
    const query = knex(ROLES.NAME)
      .where({ [ROLES.COLUMNS.NAME]: name })
      .first();
    logQuery({ logger: fastify.log, query, context: 'Find Role By Name', logTrace });
    return query;
  }

  async function createRole({ input, logTrace }) {
    const knex = this;
    const query = knex(ROLES.NAME).returning('*').insert(input);
    logQuery({ logger: fastify.log, query, context: 'Create Role', logTrace });
    const response = await query;
    return response[0];
  }

  async function updateRoleById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(ROLES.NAME)
      .where({ [ROLES.COLUMNS.ID]: id })
      .returning('*')
      .update(input);
    logQuery({ logger: fastify.log, query, context: 'Update Role By Id', logTrace });
    const response = await query;
    return response[0];
  }

  async function deleteRoleById({ id, logTrace }) {
    const knex = this;
    const usersWithRole = await knex('users').where({ role_id: id }).count('id as count').first();
    if (parseInt(usersWithRole.count, 10) > 0) {
      return { error: 'ROLE_IN_USE', count: usersWithRole.count };
    }
    const query = knex(ROLES.NAME).where({ [ROLES.COLUMNS.ID]: id }).delete();
    logQuery({ logger: fastify.log, query, context: 'Delete Role By Id', logTrace });
    return query;
  }

  async function findUsersByRoleId({ role_id, societyId, logTrace }) {
    const knex = this;
    let query = knex('users')
      .select(['id', 'full_name', 'email', 'role', 'is_active', 'created_at', 'last_login_at'])
      .where({ role_id })
      .orderBy('created_at', 'desc');
    if (societyId) {
      query = query.andWhere({ society_id: societyId });
    }
    logQuery({ logger: fastify.log, query, context: 'Find Users By Role Id', logTrace });
    return query;
  }

  return {
    findAllRoles,
    findRoleById,
    findRoleByName,
    createRole,
    updateRoleById,
    deleteRoleById,
    findUsersByRoleId
  };
}

module.exports = rolesRepo;
