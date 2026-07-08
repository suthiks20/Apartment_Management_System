const {
  mobileAmenitiesListHandler,
  mobileAmenityGetHandler,
  mobileAmenityCreateHandler,
  mobileAmenityUpdateHandler,
  mobileAmenityDeleteHandler,
} = require('./controller');
const {
  getMobileAmenitiesList,
  getMobileAmenityById,
  postMobileAmenity,
  putMobileAmenity,
  deleteMobileAmenity,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileAmenitiesList, handler: mobileAmenitiesListHandler(fastify) });
  fastify.route({ method: 'POST', url: '', schema: postMobileAmenity, handler: mobileAmenityCreateHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileAmenityById, handler: mobileAmenityGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/:id', schema: putMobileAmenity, handler: mobileAmenityUpdateHandler(fastify) });
  fastify.route({ method: 'DELETE', url: '/:id', schema: deleteMobileAmenity, handler: mobileAmenityDeleteHandler(fastify) });
};
