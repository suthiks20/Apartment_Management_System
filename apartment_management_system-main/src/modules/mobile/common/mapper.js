/**
 * Normalizes a resident row (from residents/services/getAll.js) into the
 * shared mobile user-list shape: { id, name, subtitle, role_tag, status }.
 */
function mapResidentToUser(r) {
  return {
    id: r.id ?? r.resident_id,
    name: r.full_name,
    subtitle: r.unit_number ? `Unit ${r.unit_number}` : (r.mobile_primary ?? null),
    role_tag: r.resident_type ?? 'RESIDENT',
    status: r.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

/**
 * Normalizes a staff row (from staff/services/getAll.js).
 */
function mapStaffToUser(s) {
  return {
    id: s.id,
    name: s.name,
    subtitle: s.department ?? s.role ?? null,
    role_tag: s.role ?? 'STAFF',
    status: s.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

/**
 * Normalizes an admin/back-office account row (from auth/services/getUsers.js).
 */
function mapAdminToUser(u) {
  return {
    id: u.id,
    name: u.full_name,
    subtitle: u.email ?? u.mobile ?? null,
    role_tag: u.role ?? 'ADMIN',
    status: u.is_active ? 'ACTIVE' : 'INACTIVE',
  };
}

module.exports = { mapResidentToUser, mapStaffToUser, mapAdminToUser };
