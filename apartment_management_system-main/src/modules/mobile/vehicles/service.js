const addVehicleService = require('../../residents/services/addVehicle');
const getAllVehiclesService = require('../../residents/services/getAllVehicles');

/**
 * Mobile Vehicle Entry + Vehicle History - thin wrappers over
 * residents/services/addVehicle.js and getAllVehicles.js, unchanged.
 */
function mobileVehiclesService(fastify) {
  const addVehicle = addVehicleService(fastify);
  const getAllVehicles = getAllVehiclesService(fastify);

  return {
    registerVehicle: ({ body, logTrace }) => addVehicle({ params: {}, body, logTrace }),
    listVehicles: ({ society_id, query, logTrace }) => getAllVehicles({ filters: { ...query, society_id }, logTrace }),
  };
}

module.exports = mobileVehiclesService;
