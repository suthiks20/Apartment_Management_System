const {
  mobileStaffListHandler,
  mobileStaffGetHandler,
  mobileStaffAttendanceListHandler,
  mobileStaffAttendanceSummaryHandler,
  mobileStaffAttendanceCreateHandler,
} = require('./controller');
const {
  getMobileStaffList,
  getMobileStaffById,
  getMobileStaffAttendance,
  getMobileStaffAttendanceSummary,
  postMobileStaffAttendance,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileStaffList, handler: mobileStaffListHandler(fastify) });
  fastify.route({ method: 'GET', url: '/attendance/summary', schema: getMobileStaffAttendanceSummary, handler: mobileStaffAttendanceSummaryHandler(fastify) });
  fastify.route({ method: 'GET', url: '/attendance', schema: getMobileStaffAttendance, handler: mobileStaffAttendanceListHandler(fastify) });
  fastify.route({ method: 'POST', url: '/attendance', schema: postMobileStaffAttendance, handler: mobileStaffAttendanceCreateHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileStaffById, handler: mobileStaffGetHandler(fastify) });
};
