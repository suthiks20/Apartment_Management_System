const bcrypt = require('bcryptjs');
const CustomError = require('../../../app/errorHandler/CustomError');
const rolesRepo = require('../repository/roles');
const authRepo = require('../../auth/repository/auth');

function createRoleUserService(fastify) {
  const { findRoleById } = rolesRepo(fastify);
  const { findUserByEmail, createUser, insertAuditLog } = authRepo(fastify);

  return async ({ roleId, body, callerId, logTrace }) => {
    fastify.log.info({ message: 'createRoleUser service', logTrace });
    const knex = await fastify.knex;

    const role = await findRoleById.call(knex, { id: roleId, logTrace });
    if (!role) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }

    const existing = await findUserByEmail.call(knex, { email: body.email, logTrace });
    if (existing) {
      throw CustomError.create({ httpCode: 409, message: 'Email already registered', code: 'CONFLICT' });
    }

    // Bug hardening (resident_id must always be set for resident-type accounts):
    // if the caller supplied a resident_id, validate it actually exists rather than
    // silently creating a user linked to nothing — this was previously unchecked and
    // a typo'd/stale id would produce an account for which GET /dashboard/resident-view
    // 404s forever with no way to tell why.
    //
    // ASSUMPTION: the `roles` table has no role_type/category column distinguishing
    // "resident" roles from "staff"/"admin" roles (confirmed via migrations
    // 20260607000001_create_table_roles.js / 20260607000003_alter_roles_add_permissions.js),
    // so we can't reliably force resident_id to be *mandatory* here without either a
    // schema change or guessing off `role.name` (which is free text on custom roles).
    // We only validate it when supplied, rather than making it required, to avoid
    // breaking legitimate staff/admin account creation through this same endpoint.
    if (body.resident_id) {
      const residentExists = await knex('residents')
        .where(knex.raw('resident_id::text = ?', [body.resident_id]))
        .whereNull('deleted_at')
        .first();
      if (!residentExists) {
        throw CustomError.create({ httpCode: 422, message: 'resident_id does not match an existing resident', code: 'UNPROCESSABLE_ENTITY' });
      }
    }

    const password_hash = await bcrypt.hash(body.password, 12);
    const permissions = typeof role.permissions === 'string' ? JSON.parse(role.permissions) : (role.permissions || []);

    const newUser = await createUser.call(knex, {
      input: {
        full_name: body.full_name,
        email: body.email,
        mobile: body.mobile || '0000000000',
        password_hash,
        role: role.name,
        role_id: roleId,
        permissions: JSON.stringify(permissions),
        society_id: body.society_id || null,
        resident_id: body.resident_id || null,
        staff_id: body.staff_id || null,
        is_active: true,
        created_by: callerId || null
      },
      logTrace
    });

    await insertAuditLog.call(knex, {
      input: {
        user_id: callerId || null,
        action: 'CREATE',
        entity_type: 'users',
        entity_id: newUser.id,
        new_value: { email: newUser.email, role: newUser.role, role_id: roleId }
      },
      logTrace
    });

    return newUser;
  };
}

module.exports = createRoleUserService;
