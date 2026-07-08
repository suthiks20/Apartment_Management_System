const bcrypt = require('bcryptjs');
const CustomError = require('../../../app/errorHandler/CustomError');

/**
 * Atomically creates a staff record and a linked auth user in a single transaction.
 * On failure the entire transaction rolls back.
 *
 * Body fields:
 *   full_name     — staff member's display name
 *   email         — unique login email
 *   mobile        — mobile number
 *   password      — plain-text (hashed before insert)
 *   society_id    — society this staff member belongs to
 *   role_id       — UUID of the role row to assign the new user to
 *   designation   — job title stored in staff.role (e.g. Security Guard, Plumber)
 *   department    — operational department (e.g. Security, Housekeeping)
 *   shift         — work shift (e.g. Morning, Night, General)
 *   reporting_to  — name/title of the person they report to
 *   is_staff_admin — boolean; sets staff.role to ADMIN for staff-admin users
 */
function createStaffWithUserService(fastify) {
  return async ({ body, callerId, logTrace }) => {
    fastify.log.info({ message: 'createStaffWithUser service', logTrace });
    const knex = await fastify.knex;

    const {
      full_name,
      email,
      mobile,
      password,
      society_id,
      role_id,
      designation,
      department,
      shift,
      reporting_to,
      is_staff_admin,
    } = body;

    if (!full_name || !email || !password || !mobile || !society_id || !role_id) {
      throw CustomError.create({ httpCode: 400, message: 'full_name, email, mobile, password, society_id and role_id are required', code: 'BAD_REQUEST' });
    }

    // Guard: no duplicate mobile per society
    const existingStaff = await knex('staff')
      .where({ society_id: Number(society_id), mobile })
      .first();
    if (existingStaff) {
      throw CustomError.create({ httpCode: 409, message: 'A staff member with this mobile number already exists in this society', code: 'CONFLICT' });
    }

    // Guard: unique email in users
    const existingUser = await knex('users').where({ email }).whereNull('deleted_at').first();
    if (existingUser) {
      throw CustomError.create({ httpCode: 409, message: 'Email already registered', code: 'CONFLICT' });
    }

    const role = await knex('roles').where({ id: role_id }).first();
    if (!role) {
      throw CustomError.create({ httpCode: 404, message: 'Role not found', code: 'NOT_FOUND' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const permissions = typeof role.permissions === 'string'
      ? JSON.parse(role.permissions)
      : (role.permissions || []);

    // staff.role stores the designation (job type). For staff-admin accounts, use 'ADMIN'.
    const staffRole = is_staff_admin ? 'ADMIN' : (designation || role.name);

    const result = await knex.transaction(async trx => {
      const [newStaff] = await trx('staff')
        .returning('*')
        .insert({
          society_id:   Number(society_id),
          name:         full_name,
          role:         staffRole,
          mobile,
          department:   department || null,
          shift:        shift || null,
          reporting_to: reporting_to || null,
          is_active:    true,
        });

      const [newUser] = await trx('users')
        .returning([
          'id', 'full_name', 'email', 'mobile', 'role', 'role_id',
          'society_id', 'staff_id', 'is_active', 'created_at',
        ])
        .insert({
          full_name,
          email,
          mobile,
          password_hash,
          role:         role.name,
          role_id,
          permissions:  JSON.stringify(permissions),
          society_id:   Number(society_id),
          staff_id:     newStaff.id,
          is_active:    true,
          created_by:   callerId || null,
        });

      return { staff: newStaff, user: newUser };
    });

    return result;
  };
}

module.exports = createStaffWithUserService;
