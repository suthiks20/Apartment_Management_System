const { mobileVehicleCreateHandler, mobileVehiclesListHandler } = require('./controller');
const { postMobileVehicle, getMobileVehiclesList } = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileVehiclesList, handler: mobileVehiclesListHandler(fastify) });
  fastify.route({ method: 'POST', url: '', schema: postMobileVehicle, handler: mobileVehicleCreateHandler(fastify) });
};
