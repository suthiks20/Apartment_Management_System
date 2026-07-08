const {
  mobileVendorsListHandler,
  mobileVendorGetHandler,
  mobileVendorCreateHandler,
  mobileVendorUpdateHandler,
  mobileVendorDeleteHandler,
} = require('./controller');
const {
  getMobileVendorsList,
  getMobileVendorById,
  postMobileVendor,
  putMobileVendor,
  deleteMobileVendor,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileVendorsList, handler: mobileVendorsListHandler(fastify) });
  fastify.route({ method: 'POST', url: '', schema: postMobileVendor, handler: mobileVendorCreateHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileVendorById, handler: mobileVendorGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/:id', schema: putMobileVendor, handler: mobileVendorUpdateHandler(fastify) });
  fastify.route({ method: 'DELETE', url: '/:id', schema: deleteMobileVendor, handler: mobileVendorDeleteHandler(fastify) });
};
