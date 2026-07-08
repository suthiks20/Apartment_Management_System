const USERS = {
  NAME: 'users',
  COLUMNS: {
    ID: 'id',
    SOCIETY_ID: 'society_id',
    FULL_NAME: 'full_name',
    EMAIL: 'email',
    MOBILE: 'mobile',
    PASSWORD_HASH: 'password_hash',
    ROLE: 'role',
    IS_ACTIVE: 'is_active',
    MFA_ENABLED: 'mfa_enabled',
    MFA_SECRET: 'mfa_secret',
    LAST_LOGIN_AT: 'last_login_at',
    CREATED_AT: 'created_at',
    UPDATED_AT: 'updated_at',
    DELETED_AT: 'deleted_at',
    CREATED_BY: 'created_by',
    UPDATED_BY: 'updated_by'
  },
  ROLES: {
    SUPER_ADMIN: 'SUPER_ADMIN',
    ADMIN: 'ADMIN',
    ACCOUNTANT: 'ACCOUNTANT',
    SECURITY: 'SECURITY',
    RESIDENT: 'RESIDENT'
  }
};

const SESSIONS = {
  NAME: 'sessions',
  COLUMNS: {
    ID: 'id',
    USER_ID: 'user_id',
    REFRESH_TOKEN: 'refresh_token',
    EXPIRES_AT: 'expires_at',
    IS_REVOKED: 'is_revoked',
    IP_ADDRESS: 'ip_address',
    USER_AGENT: 'user_agent',
    CREATED_AT: 'created_at'
  }
};

const AUDIT_LOGS = {
  NAME: 'audit_logs',
  COLUMNS: {
    ID: 'id',
    USER_ID: 'user_id',
    SOCIETY_ID: 'society_id',
    ACTION: 'action',
    ENTITY_TYPE: 'entity_type',
    ENTITY_ID: 'entity_id',
    OLD_VALUE: 'old_value',
    NEW_VALUE: 'new_value',
    IP_ADDRESS: 'ip_address',
    USER_AGENT: 'user_agent',
    CREATED_AT: 'created_at'
  },
  ACTIONS: {
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
    DELETE: 'DELETE',
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    REGISTER: 'REGISTER',
    DEACTIVATE: 'DEACTIVATE',
    REFRESH: 'REFRESH'
  }
};

module.exports = { USERS, SESSIONS, AUDIT_LOGS };
