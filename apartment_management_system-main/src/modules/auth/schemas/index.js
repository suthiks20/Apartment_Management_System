const postRegister     = require('./register');
const postLogin        = require('./login');
const postRefresh      = require('./refresh');
const postLogout       = require('./logout');
const getMe            = require('./me');           // Bug 4 fix: added /auth/me schema
const getUsersSchema   = require('./getUsers');
const getUserByIdSchema = require('./getUserById');
const putUpdateUser    = require('./updateUser');
const putDeactivateUser = require('./deactivateUser');
const getAuditLogsSchema = require('./getAuditLogs');

module.exports = {
  postRegister,
  postLogin,
  postRefresh,
  postLogout,
  getMe,
  getUsers:       getUsersSchema,
  getUserById:    getUserByIdSchema,
  putUpdateUser,
  putDeactivateUser,
  getAuditLogs:   getAuditLogsSchema,
};