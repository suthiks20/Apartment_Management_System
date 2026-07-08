const { FINANCE_ROLES } = require('../../financials/commons/rbac');

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SOCIETY_ADMIN', 'MANAGER'];

/**
 * Read-only projection of what the mobile app is allowed to see/do, derived
 * from the role already attached to request.user by the global JWT hook.
 * Individual aggregated services still enforce their own RBAC independently -
 * these flags only drive client-side UI, they grant nothing by themselves.
 */
function buildMobilePermissions(user) {
  const role = user?.role;
  return {
    role,
    is_admin: ADMIN_ROLES.includes(role),
    can_view_finance: FINANCE_ROLES.DASHBOARD_READ.includes(role),
  };
}

module.exports = { buildMobilePermissions, ADMIN_ROLES };
