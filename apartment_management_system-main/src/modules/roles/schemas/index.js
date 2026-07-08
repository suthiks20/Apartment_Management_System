const societyIdQuerystring = {
  type: 'object',
  properties: {
    society_id: { type: 'number' }
  }
};

const listRoles = {
  tags: ['Roles'],
  summary: 'List all dynamic roles',
  querystring: societyIdQuerystring,
  response: { 200: { type: 'object', properties: { data: { type: 'array' }, total: { type: 'number' } } } }
};

const createRole = {
  tags: ['Roles'],
  summary: 'Create a new dynamic role',
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      description: { type: 'string', maxLength: 255 },
      permissions: { type: 'array', items: { type: 'string' } },
      society_id: { type: 'number' }
    }
  }
};

const updateRole = {
  tags: ['Roles'],
  summary: 'Update a role',
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
  body: {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2, maxLength: 100 },
      description: { type: 'string', maxLength: 255 },
      permissions: { type: 'array', items: { type: 'string' } }
    }
  }
};

const deleteRole = {
  tags: ['Roles'],
  summary: 'Delete a role',
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } }
};

const getRoleUsers = {
  tags: ['Roles'],
  summary: 'List users assigned to a role',
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
  querystring: societyIdQuerystring
};

const createRoleUser = {
  tags: ['Roles'],
  summary: 'Create a user and assign to a role',
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
  body: {
    type: 'object',
    required: ['full_name', 'email', 'password'],
    properties: {
      full_name: { type: 'string', minLength: 2, maxLength: 150 },
      email: { type: 'string', format: 'email' },
      password: { type: 'string', minLength: 6 },
      mobile: { type: 'string' },
      society_id: { type: 'number' }
    }
  }
};

module.exports = { listRoles, createRole, updateRole, deleteRole, getRoleUsers, createRoleUser };
