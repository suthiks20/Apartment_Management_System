const ROLES = {
  NAME: 'roles',
  COLUMNS: {
    ID: 'id',
    NAME: 'name',
    DESCRIPTION: 'description',
    PERMISSIONS: 'permissions',
    IS_SYSTEM: 'is_system',
    SOCIETY_ID: 'society_id',
    CREATED_AT: 'created_at',
    UPDATED_AT: 'updated_at',
    CREATED_BY: 'created_by'
  }
};

const ALL_PERMISSION_MODULES = [
  'dashboard',
  'societies',
  'blocks',
  'units',
  'residents',
  'visitors',
  'complaints',
  'maintenance',
  'finance',
  'amenities',
  'staff',
  'assets',
  'communication',
  'notices',
  'meetings',
  'compliance',
  'reports',
  'roles',
  'users',
  'settings',
  'audit-logs'
];

const PERMISSION_ACTIONS = ['view', 'create', 'update', 'delete', 'approve', 'manage', 'import', 'export'];

module.exports = { ROLES, ALL_PERMISSION_MODULES, PERMISSION_ACTIONS };
