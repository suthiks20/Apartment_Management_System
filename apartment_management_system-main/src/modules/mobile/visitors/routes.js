const {
  mobileVisitorRegisterHandler,
  mobileVisitorQrCreateHandler,
  mobileVisitorQrListHandler,
} = require('./controller');
const {
  postMobileVisitorRegister,
  postMobileVisitorQr,
  getMobileVisitorQrList,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'POST',
    url: '',
    schema: postMobileVisitorRegister,
    handler: mobileVisitorRegisterHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '/qr',
    schema: postMobileVisitorQr,
    handler: mobileVisitorQrCreateHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/qr',
    schema: getMobileVisitorQrList,
    handler: mobileVisitorQrListHandler(fastify),
  });
};
