const register     = require('./register');
const login        = require('./login');
const refresh      = require('./refresh');
const logout       = require('./logout');
const me           = require('./me');           // Bug 4 fix: added /auth/me handler
const getUsers     = require('./getUsers');
const getUserById  = require('./getUserById');
const updateUser   = require('./updateUser');
const deactivateUser = require('./deactivateUser');
const getAuditLogs = require('./getAuditLogs');

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  getUsers,
  getUserById,
  updateUser,
  deactivateUser,
  getAuditLogs,
};