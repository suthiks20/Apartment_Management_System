const mobileSecurityDashboardHandler = require('./controller');
const {
  mobileSecurityScanCheckInHandler,
  mobileSecurityScanCheckOutHandler,
  mobileSecurityScanResidentQrHandler,
} = require('./controller');
const {
  getMobileSecurityDashboard,
  postMobileSecurityScanCheckIn,
  postMobileSecurityScanCheckOut,
  getMobileSecurityScanResidentQr,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '/dashboard',
    schema: getMobileSecurityDashboard,
    handler: mobileSecurityDashboardHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '/scan/visitors/:id/check-in',
    schema: postMobileSecurityScanCheckIn,
    handler: mobileSecurityScanCheckInHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '/scan/visitors/:id/check-out',
    schema: postMobileSecurityScanCheckOut,
    handler: mobileSecurityScanCheckOutHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/scan/resident-qr',
    schema: getMobileSecurityScanResidentQr,
    handler: mobileSecurityScanResidentQrHandler(fastify),
  });
};
