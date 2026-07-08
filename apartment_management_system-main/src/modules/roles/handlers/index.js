const listRolesService = require('../services/listRoles');
const createRoleService = require('../services/createRole');
const updateRoleService = require('../services/updateRole');
const deleteRoleService = require('../services/deleteRole');
const getRoleUsersService = require('../services/getRoleUsers');
const createRoleUserService = require('../services/createRoleUser');
const CustomError = require('../../../app/errorHandler/CustomError');

const MANAGE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SOCIETY_ADMIN', 'MANAGER'];

function requireRole(request, allowed = MANAGE_ROLES, msg = 'Forbidden') {
  if (!allowed.includes(request.user.role)) {
    throw CustomError.create({ httpCode: 403, message: msg, code: 'REQUEST_FORBIDDEN' });
  }
}

function listRoles(fastify) {
  const service = listRolesService(fastify);
  return async (request, reply) => {
    const societyId = request.query.society_id ?? null;
    const roles = await service({ societyId, logTrace: request.logTrace });
    return reply.code(200).send({ data: roles, total: roles.length });
  };
}

function createRole(fastify) {
  const service = createRoleService(fastify);
  return async (request, reply) => {
    requireRole(request, MANAGE_ROLES, 'Only admins can create roles');
    const societyId = request.query.society_id ?? request.body.society_id ?? null;
    const role = await service({ body: { ...request.body, society_id: societyId }, callerId: request.user.user_id, logTrace: request.logTrace });
    return reply.code(201).send({ data: role });
  };
}

function updateRole(fastify) {
  const service = updateRoleService(fastify);
  return async (request, reply) => {
    requireRole(request, MANAGE_ROLES, 'Only admins can update roles');
    const role = await service({ id: request.params.id, body: request.body, logTrace: request.logTrace });
    return reply.code(200).send({ data: role });
  };
}

function deleteRole(fastify) {
  const service = deleteRoleService(fastify);
  return async (request, reply) => {
    requireRole(request, MANAGE_ROLES, 'Only admins can delete roles');
    const result = await service({ id: request.params.id, logTrace: request.logTrace });
    return reply.code(200).send(result);
  };
}

function getRoleUsers(fastify) {
  const service = getRoleUsersService(fastify);
  return async (request, reply) => {
    const societyId = request.query.society_id ?? null;
    const result = await service({ id: request.params.id, societyId, logTrace: request.logTrace });
    return reply.code(200).send({ data: result });
  };
}

function createRoleUser(fastify) {
  const service = createRoleUserService(fastify);
  return async (request, reply) => {
    requireRole(request, MANAGE_ROLES, 'Only admins can create users');
    const user = await service({ roleId: request.params.id, body: request.body, callerId: request.user.user_id, logTrace: request.logTrace });
    return reply.code(201).send({ data: user });
  };
}

module.exports = { listRoles, createRole, updateRole, deleteRole, getRoleUsers, createRoleUser };
