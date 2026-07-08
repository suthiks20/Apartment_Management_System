const crypto = require('crypto');
const CustomError = require('../../../app/errorHandler/CustomError');
const makeGetAllResidents = require('../../residents/services/getAll');
const getAllStaffService = require('../../staff/services/getAll');
const getUsersService = require('../../auth/services/getUsers');
const getResidentsByIdService = require('../../residents/services/getById');
const getStaffByIdService = require('../../staff/services/getById');
const getUserByIdService = require('../../auth/services/getUserById');
const createResidentsService = require('../../residents/services/create');
const createStaffService = require('../../staff/services/create');
const registerService = require('../../auth/services/register');
const updateResidentsService = require('../../residents/services/update');
const updateStaffService = require('../../staff/services/update');
const updateUserService = require('../../auth/services/updateUser');
const deleteResidentsService = require('../../residents/services/delete');
const deleteStaffService = require('../../staff/services/delete');
const deactivateUserService = require('../../auth/services/deactivateUser');
const { aggregate } = require('../common/helpers');
const { mapResidentToUser, mapStaffToUser, mapAdminToUser } = require('../common/mapper');

// resident_type values (residents/services/create.js) - a real, closed enum in this codebase
const RESIDENT_ROLES = ['OWNER', 'TENANT', 'FAMILY'];
// auth `users.role` enum (auth/commons/constants.js USERS.ROLES) - the back-office/login account roles
const AUTH_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'SECURITY', 'RESIDENT'];

/**
 * Classifies a mobile "role" value into which existing module owns it.
 * Anything that isn't a resident_type or an auth USERS.ROLES value is treated
 * as a staff designation (staff.role is free text - e.g. "Housekeeping",
 * "Plumber", "Vendor" - per staff/services/createStaffWithUser.js).
 */
function classifyRole(role) {
  if (RESIDENT_ROLES.includes(role)) return 'resident';
  if (AUTH_ROLES.includes(role)) return 'admin';
  return 'staff';
}

function splitFullName(fullName) {
  if (!fullName) return { first_name: '', last_name: '' };
  const parts = String(fullName).trim().split(/\s+/);
  return { first_name: parts[0] || '', last_name: parts.slice(1).join(' ') };
}

function combineName(first_name, last_name) {
  return [first_name, last_name].filter(Boolean).join(' ').trim();
}

function toResidentOutput(r) {
  const { first_name, last_name } = splitFullName(r.full_name);
  return {
    id: r.id ?? r.resident_id,
    first_name,
    last_name,
    email: r.email ?? null,
    mobile: r.mobile_primary ?? null,
    role: r.resident_type ?? 'RESIDENT',
    unit_number: r.unit_number ?? null,
    move_in_date: r.move_in_date ?? null,
    status: r.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

// staff table has no email column (see migrations/20240101000007_create_table_staff.js) -
// email is genuinely null here, not omitted by mistake.
function toStaffOutput(s) {
  const { first_name, last_name } = splitFullName(s.name);
  return {
    id: s.id,
    first_name,
    last_name,
    email: null,
    mobile: s.mobile ?? null,
    role: s.role ?? 'STAFF',
    unit_number: null,
    move_in_date: null,
    status: s.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

// admin/back-office `users` rows have no unit_number/move_in_date - not applicable to this entity.
function toAdminOutput(u) {
  const { first_name, last_name } = splitFullName(u.full_name);
  return {
    id: u.id,
    first_name,
    last_name,
    email: u.email ?? null,
    mobile: u.mobile ?? null,
    role: u.role ?? 'ADMIN',
    unit_number: null,
    move_in_date: null,
    status: u.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

function isNotFound(err) {
  return err instanceof CustomError && err.code === 404;
}

/**
 * Mobile Users module - pure aggregation layer over three real, pre-existing
 * "user" domains (residents, staff, back-office auth accounts). GET /v1/mobile/users
 * already lists all three as one unified list without a type prefix on `id`
 * (see mapper.js) - so :id here is genuinely ambiguous by construction, and
 * resolving it means trying each domain's own getById in turn until one hits.
 * No new repository methods are added; every read/write below is a call into
 * an existing residents/staff/auth service.
 */
function mobileUsersService(fastify) {
  const getAllResidents = makeGetAllResidents(fastify);
  const getAllStaff = getAllStaffService(fastify);
  const getUsers = getUsersService(fastify);

  const getResidentById = getResidentsByIdService(fastify);
  const getStaffById = getStaffByIdService(fastify);
  const getAuthUserById = getUserByIdService(fastify);

  const createResident = createResidentsService(fastify);
  const createStaff = createStaffService(fastify);
  const register = registerService(fastify);

  const updateResident = updateResidentsService(fastify);
  const updateStaff = updateStaffService(fastify);
  const updateAuthUser = updateUserService(fastify);

  const deleteResident = deleteResidentsService(fastify);
  const deleteStaffRecord = deleteStaffService(fastify);
  const deactivateAuthUser = deactivateUserService(fastify);

  async function resolveUnitId({ society_id, unit_number, logTrace }) {
    if (!unit_number) return null;
    const knex = await fastify.knex;
    const unit = await knex('units')
      .where({ society_id, unit_number, is_active: true })
      .first();
    if (!unit) {
      throw CustomError.create({ httpCode: 404, message: `Unit "${unit_number}" not found`, code: 'NOT_FOUND' });
    }
    return unit.unit_id;
  }

  /** Mirrors the GET-list aggregation: try resident, then staff, then admin user. */
  async function resolveEntity({ id, callerRole, callerSocietyId, logTrace }) {
    try {
      const record = await getResidentById({ params: { id }, logTrace });
      return { type: 'resident', record };
    } catch (err) {
      if (!isNotFound(err)) throw err;
    }

    try {
      const record = await getStaffById({ id, logTrace });
      return { type: 'staff', record };
    } catch (err) {
      if (!isNotFound(err)) throw err;
    }

    try {
      const record = await getAuthUserById({ params: { id }, callerRole, callerSocietyId, logTrace });
      return { type: 'admin', record };
    } catch (err) {
      if (!isNotFound(err)) throw err;
    }

    throw CustomError.create({ httpCode: 404, message: 'User not found', code: 'NOT_FOUND' });
  }

  // ─── LIST (unchanged - existing GET /v1/mobile/users) ──────────────────────
  async function listUsers({ filter, society_id, user, logTrace }) {
    const tasks = {};

    if (filter === 'all' || filter === 'residents') {
      tasks.residents = () => getAllResidents({ query: { society_id, page_size: 200 } });
    }
    if (filter === 'all' || filter === 'staff') {
      tasks.staff = () => getAllStaff({ filters: { society_id }, logTrace });
    }
    if (filter === 'all' || filter === 'admins') {
      tasks.admins = () => getUsers({
        query: { pageSize: 200 },
        callerRole: user.role,
        callerSocietyId: society_id,
        logTrace,
      });
    }

    const results = await aggregate(tasks, { logger: fastify.log, logTrace });

    const users = [
      ...(results.residents?.data ?? []).map(mapResidentToUser),
      ...(results.staff ?? []).map(mapStaffToUser),
      ...(results.admins ?? []).map(mapAdminToUser),
    ];

    return { filter, total: users.length, users };
  }

  // ─── CREATE ─────────────────────────────────────────────────────────────────
  async function createUser({ body, society_id, user, logTrace }) {
    const domain = classifyRole(body.role);
    const full_name = combineName(body.first_name, body.last_name);

    if (domain === 'resident') {
      const unit_id = await resolveUnitId({ society_id, unit_number: body.unit_number, logTrace });
      const resident = await createResident({
        body: {
          society_id,
          unit_id,
          full_name,
          mobile_primary: body.mobile,
          email: body.email,
          resident_type: body.role,
          move_in_date: body.move_in_date,
        },
        logTrace,
      });
      return toResidentOutput({ ...resident, unit_number: body.unit_number });
    }

    if (domain === 'staff') {
      const staff = await createStaff({
        body: {
          society_id,
          name: full_name,
          mobile: body.mobile,
          role: body.role,
        },
        logTrace,
      });
      return toStaffOutput(staff);
    }

    // domain === 'admin': reuse auth/services/register.js verbatim (same
    // SUPER_ADMIN-only restriction, same hashing/audit logic). The mobile
    // Add User screen collects no password, so a random temporary one is
    // generated here purely to satisfy register.js's existing contract -
    // no new auth business logic is added.
    const temporaryPassword = crypto.randomBytes(12).toString('base64url');
    const created = await register({
      body: {
        full_name,
        email: body.email,
        mobile: body.mobile,
        role: body.role,
        society_id,
        password: temporaryPassword,
      },
      callerRole: user.role,
      logTrace,
    });

    if (body.send_welcome_email) {
      // Documented limitation: no email/mailer service exists anywhere in this
      // codebase (verified by search). The flag is accepted so the mobile
      // client isn't broken, but no email is actually sent.
      fastify.log.warn({
        message: 'send_welcome_email requested but no mailer service exists in this codebase - email was not sent',
        user_id: created.id,
        logTrace,
      });
    }

    return toAdminOutput(created);
  }

  // ─── GET BY ID ──────────────────────────────────────────────────────────────
  async function getUserById({ id, callerRole, callerSocietyId, logTrace }) {
    const { type, record } = await resolveEntity({ id, callerRole, callerSocietyId, logTrace });
    if (type === 'resident') return toResidentOutput(record);
    if (type === 'staff') return toStaffOutput(record);
    return toAdminOutput(record);
  }

  // ─── UPDATE ─────────────────────────────────────────────────────────────────
  async function updateUser({
    id, body, society_id, callerRole, callerSocietyId, callerUserId, logTrace,
  }) {
    const { type } = await resolveEntity({ id, callerRole, callerSocietyId, logTrace });
    const full_name = (body.first_name || body.last_name)
      ? combineName(body.first_name, body.last_name)
      : undefined;

    if (type === 'resident') {
      const unit_id = body.unit_number
        ? await resolveUnitId({ society_id, unit_number: body.unit_number, logTrace })
        : undefined;
      const updated = await updateResident({
        params: { id },
        body: {
          ...(full_name && { full_name }),
          ...(body.mobile && { mobile_primary: body.mobile }),
          ...(body.email && { email: body.email }),
          ...(body.role && { resident_type: body.role }),
          ...(body.move_in_date && { move_in_date: body.move_in_date }),
          ...(unit_id && { unit_id }),
        },
        logTrace,
      });
      return toResidentOutput({ ...updated, unit_number: body.unit_number ?? updated.unit_number });
    }

    if (type === 'staff') {
      const updated = await updateStaff({
        id,
        body: {
          ...(full_name && { name: full_name }),
          ...(body.mobile && { mobile: body.mobile }),
          ...(body.role && { role: body.role }),
        },
        logTrace,
      });
      return toStaffOutput(updated);
    }

    const updated = await updateAuthUser({
      params: { id },
      body: {
        ...(full_name && { full_name }),
        ...(body.mobile && { mobile: body.mobile }),
        ...(body.role && { role: body.role }),
      },
      callerRole,
      callerSocietyId,
      callerUserId,
      logTrace,
    });
    return toAdminOutput(updated);
  }

  // ─── DELETE ─────────────────────────────────────────────────────────────────
  async function deleteUser({ id, callerRole, callerSocietyId, callerUserId, logTrace }) {
    const { type } = await resolveEntity({ id, callerRole, callerSocietyId, logTrace });

    if (type === 'resident') {
      // Existing behaviour: soft delete (is_active=false, deleted_at set) + cascades.
      await deleteResident({ params: { id }, logTrace });
      return { id, status: 'INACTIVE', deleted: 'soft' };
    }

    if (type === 'staff') {
      // Existing behaviour: staff/repository/staff.js deleteById is a hard delete.
      // Reused as-is, per instruction not to change existing delete semantics.
      await deleteStaffRecord({ id, logTrace });
      return { id, status: 'DELETED', deleted: 'hard' };
    }

    // Existing behaviour: auth/services/deactivateUser.js deactivates + revokes
    // sessions rather than deleting the row.
    await deactivateAuthUser({ params: { id }, callerRole, callerSocietyId, callerUserId, logTrace });
    return { id, status: 'INACTIVE', deleted: 'deactivated' };
  }

  return {
    listUsers, createUser, getUserById, updateUser, deleteUser,
  };
}

function assertSupportedFilter(filter) {
  const SUPPORTED = ['all', 'residents', 'staff', 'admins'];
  if (!SUPPORTED.includes(filter)) {
    throw CustomError.create({
      httpCode: 400,
      message: `Unsupported filter "${filter}". Supported: ${SUPPORTED.join(', ')}. ` +
        '"suspended" is not available: residents/staff/users tables only have a boolean ' +
        'is_active column, not a distinct suspended status.',
      code: 'UNSUPPORTED_FILTER',
    });
  }
}

module.exports = mobileUsersService;
module.exports.assertSupportedFilter = assertSupportedFilter;
