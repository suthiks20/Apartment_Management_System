const getAllStaffService = require('../../staff/services/getAll');
const getStaffByIdService = require('../../staff/services/getById');
const getStaffAttendanceService = require('../../staff/services/getAttendance');
const getStaffAttendanceSummaryService = require('../../staff/services/getAttendanceSummary');
const createStaffAttendanceService = require('../../staff/services/createAttendance');

/**
 * Mobile Staff Directory + Staff Attendance - thin wrappers over
 * staff/services/*.js, unchanged.
 */
function mobileStaffService(fastify) {
  const getAll = getAllStaffService(fastify);
  const getById = getStaffByIdService(fastify);
  const getAttendance = getStaffAttendanceService(fastify);
  const getAttendanceSummary = getStaffAttendanceSummaryService(fastify);
  const createAttendance = createStaffAttendanceService(fastify);

  return {
    listStaff: ({ society_id, query, logTrace }) => getAll({ filters: { ...query, society_id }, logTrace }),
    getStaffMember: ({ id, logTrace }) => getById({ id, logTrace }),
    listAttendance: ({ society_id, query, logTrace }) => getAttendance({ filters: { ...query, society_id }, logTrace }),
    getAttendanceSummary: ({ society_id, query, logTrace }) => getAttendanceSummary({ filters: { ...query, society_id }, logTrace }),
    markAttendance: ({ body, logTrace }) => createAttendance({ input: body, logTrace }),
  };
}

module.exports = mobileStaffService;
