const { reuseValidation } = require('../common/schemaHelpers');
const getAllStaff = require('../../staff/schemas/getAll');
const getStaffById = require('../../staff/schemas/getById');
const getAllAttendance = require('../../staff/schemas/getAllAttendance');
const getAttendanceSummary = require('../../staff/schemas/getAttendanceSummary');
const createAttendance = require('../../staff/schemas/createAttendance');

const getMobileStaffList = reuseValidation(getAllStaff, {
  summary: 'Staff Directory - list',
  description: 'Reuses staff/services/getAll.js as-is.',
  dataType: 'array',
});

const getMobileStaffById = reuseValidation(getStaffById, {
  summary: 'Staff Directory - detail',
  description: 'Reuses staff/services/getById.js as-is.',
});

const getMobileStaffAttendance = reuseValidation(getAllAttendance, {
  summary: 'Staff Attendance - list',
  description: 'Reuses staff/services/getAttendance.js as-is.',
});

const getMobileStaffAttendanceSummary = reuseValidation(getAttendanceSummary, {
  summary: 'Staff Attendance - summary counts',
  description: 'Reuses staff/services/getAttendanceSummary.js as-is.',
});

const postMobileStaffAttendance = reuseValidation(createAttendance, {
  summary: 'Staff Attendance - mark',
  description: 'Reuses staff/services/createAttendance.js as-is.',
  successCode: 201,
});

module.exports = {
  getMobileStaffList,
  getMobileStaffById,
  getMobileStaffAttendance,
  getMobileStaffAttendanceSummary,
  postMobileStaffAttendance,
};
