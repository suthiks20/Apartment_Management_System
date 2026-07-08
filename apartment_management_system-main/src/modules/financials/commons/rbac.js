const CustomError = require('../../../app/errorHandler/CustomError');

const FINANCE_ROLES = {
  INVOICE_CREATE:    ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  INVOICE_READ:      ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  INVOICE_READ_OWN:  ['RESIDENT'],
  // OWNER_MONITORS_TENANT: an OWNER resident (resident_type on the JWT) whose unit is
  // currently TENANT_OCCUPIED may additionally read invoices/payments raised against
  // the tenant currently on their unit (residents.owner_resident_id = owner's resident_id).
  // Read-only, unit-scoped — never exposes any other unit's finance data.
  INVOICE_READ_OWN_UNIT_AS_OWNER: ['RESIDENT'],
  PAYMENT_CREATE:    ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  PAYMENT_READ:      ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  MAINTENANCE_READ:  ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  MAINTENANCE_WRITE: ['SUPER_ADMIN', 'ADMIN'],
  EXPENSE_CREATE:    ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  EXPENSE_READ:      ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  EXPENSE_APPROVE:   ['SUPER_ADMIN', 'ADMIN'],
  EXPENSE_CAT_WRITE: ['SUPER_ADMIN', 'ADMIN'],
  EXPENSE_CAT_READ:  ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
  DASHBOARD_READ:    ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'],
};

// A role is treated as an administrator when its name contains "admin"
// (case-insensitive). This matches every admin-type role in the system without a
// hardcoded list: 'ADMIN', 'Admin', 'admin', 'SUPER_ADMIN', and custom admin roles
// minted by the Admin Roles module such as 'Society Admin', 'Billing Admin',
// 'Finance Admin', 'Manager Admin'. Non-admin roles — Resident, Owner, Security,
// Guard, Housekeeping, Vendor, Staff, Manager — contain no "admin" token and stay denied.
//
// Why name-based and not permission-based: the project does have a role/permission
// model (roles.permissions / users.permissions jsonb), but its seeded data grants the
// full finance.* permission set to nearly every role (Owner, Security, Housekeeping,
// even Resident), so gating on 'finance.view' would leak Finance to the whole deny list.
// There is also no is_admin / role_type flag on the roles table. Admin-name detection is
// therefore the only reliable signal, exactly the fallback strategy the requirement calls for.
const ADMIN_ROLE_PATTERN = /admin/i;

function isAdminRole(role) {
  return ADMIN_ROLE_PATTERN.test(String(role || ''));
}

function requireRole(allowedRoles, userRole) {
  // 1) Case-insensitive exact match against the declared roles. Roles are stored with
  //    inconsistent casing in `users.role` (e.g. 'Admin' vs 'ADMIN', 'Resident' vs
  //    'RESIDENT') and the JWT carries the row verbatim, so a case-sensitive compare
  //    silently 403s every finance endpoint for non-uppercase roles.
  const normalized = String(userRole || '').toUpperCase();
  const explicitlyAllowed = allowedRoles.some((role) => String(role).toUpperCase() === normalized);

  // 2) Admin-privilege override — ONLY for actions already granted to ADMIN. This lets any
  //    admin-type role (including custom ones) through wherever a plain ADMIN is allowed,
  //    while preserving every finer-grained rule: RESIDENT-only own-invoice reads never
  //    grant admins here, and ACCOUNTANT-vs-ADMIN distinctions on approve/write stay intact.
  const adminActionsAllowed = allowedRoles.some((role) => String(role).toUpperCase() === 'ADMIN');
  const allowed = explicitlyAllowed || (adminActionsAllowed && isAdminRole(userRole));

  if (!allowed) {
    throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
  }
}

module.exports = { requireRole, isAdminRole, FINANCE_ROLES };
