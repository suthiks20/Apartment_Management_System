const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const getMobileUsersList = {
  tags: ['MOBILE'],
  summary: 'Mobile Users List (aggregated)',
  description: [
    'Single aggregated payload for the mobile users list screen.',
    'Combines residents/services/getAll.js, staff/services/getAll.js and',
    'auth/services/getUsers.js into one normalized list. Pure aggregation - no new business logic.',
    'filter=suspended is not supported: no status/suspended column exists on residents/staff/users.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      filter: { type: 'string', enum: ['all', 'residents', 'staff', 'admins', 'suspended'], default: 'all' },
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          additionalProperties: true,
          properties: {
            filter: { type: 'string' },
            total: { type: 'integer' },
            users: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: ['string', 'integer'] },
                  name: { type: ['string', 'null'] },
                  subtitle: { type: ['string', 'null'] },
                  role_tag: { type: ['string', 'null'] },
                  status: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

const mobileUserRecord = {
  type: 'object',
  properties: {
    id: { type: ['string', 'integer'] },
    first_name: { type: 'string' },
    last_name: { type: 'string' },
    email: { type: ['string', 'null'] },
    mobile: { type: ['string', 'null'] },
    role: { type: 'string' },
    unit_number: { type: ['string', 'null'] },
    move_in_date: { type: ['string', 'null'] },
    status: { type: 'string' },
  },
};

const mobileUserBody = {
  type: 'object',
  properties: {
    first_name: { type: 'string' },
    last_name: { type: 'string' },
    email: { type: 'string', format: 'email' },
    mobile: { type: 'string' },
    role: { type: 'string' },
    unit_number: { type: 'string' },
    move_in_date: { type: 'string', format: 'date' },
    send_welcome_email: { type: 'boolean' },
  },
};

const postMobileUser = {
  tags: ['MOBILE'],
  summary: 'Create a user (Add User screen)',
  description: [
    'Routes to the correct existing service based on `role`: residents/services/create.js',
    'for resident_type roles (OWNER/TENANT/FAMILY), staff/services/create.js for staff',
    'designations, or auth/services/register.js for back-office roles (SUPER_ADMIN/ADMIN/',
    'ACCOUNTANT/SECURITY/RESIDENT). No new business logic - a temporary password is generated',
    'only to satisfy register.js\'s existing contract when creating a back-office account.',
    'send_welcome_email is accepted but not acted on: no mailer service exists in this codebase.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    },
  },
  body: {
    ...mobileUserBody,
    required: ['first_name', 'mobile', 'role'],
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: mobileUserRecord,
      },
    },
    ...errorSchemas,
  },
};

const getMobileUserById = {
  tags: ['MOBILE'],
  summary: 'Get a user by id (Add/Edit User screen)',
  description: [
    'The id may belong to a resident, a staff member or a back-office auth account -',
    'the same three sources aggregated by GET /v1/mobile/users. Each is tried via its own',
    'existing getById service (residents/staff/auth) until one matches.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: mobileUserRecord,
      },
    },
    ...errorSchemas,
  },
};

const putMobileUser = {
  tags: ['MOBILE'],
  summary: 'Update a user (Add/Edit User screen)',
  description: 'Resolves the id to resident/staff/admin (see GET :id) then reuses that domain\'s existing update service.',
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    },
  },
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  body: mobileUserBody,
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: mobileUserRecord,
      },
    },
    ...errorSchemas,
  },
};

const deleteMobileUser = {
  tags: ['MOBILE'],
  summary: 'Delete/deactivate a user (Add/Edit User screen)',
  description: [
    'Resolves the id to resident/staff/admin (see GET :id) then reuses that domain\'s',
    'existing delete behaviour as-is: residents are soft-deleted (cascades to vehicles/pets),',
    'staff are hard-deleted (existing staff/repository/staff.js behaviour, unchanged here),',
    'and back-office accounts are deactivated + have sessions revoked (auth/services/deactivateUser.js).',
    'No permanent deletion is introduced where it did not already exist.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            status: { type: 'string' },
            deleted: { type: 'string', enum: ['soft', 'hard', 'deactivated'] },
          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = {
  getMobileUsersList,
  postMobileUser,
  getMobileUserById,
  putMobileUser,
  deleteMobileUser,
};
