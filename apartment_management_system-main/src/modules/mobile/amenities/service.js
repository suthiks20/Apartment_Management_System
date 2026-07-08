const getAllAmenitiesService = require('../../amenities/services/getAll');
const getAmenitiesByIdService = require('../../amenities/services/getById');
const createAmenitiesService = require('../../amenities/services/create');
const updateAmenitiesService = require('../../amenities/services/update');
const deleteAmenitiesService = require('../../amenities/services/delete');

/**
 * Mobile Amenities Booking (catalog view) + Amenity Management (CRUD) -
 * thin wrappers over amenities/services/*.js, unchanged.
 *
 * NOTE: there is no booking/reservation table in this codebase
 * (migrations/20240101000006_create_table_amenities.js marks
 * amenity_slots/amenity_bookings as an unbuilt FRD TODO), so the "Amenities
 * Booking" screen can only be backed by the amenity catalog below - actually
 * reserving a slot is not possible without a schema change, which is out of
 * scope here. That gap is documented, not papered over with invented data.
 */
function mobileAmenitiesService(fastify) {
  const getAll = getAllAmenitiesService(fastify);
  const getById = getAmenitiesByIdService(fastify);
  const create = createAmenitiesService(fastify);
  const update = updateAmenitiesService(fastify);
  const deleteAmenity = deleteAmenitiesService(fastify);

  return {
    listAmenities: ({ society_id, query, logTrace }) => getAll({ filters: { ...query, society_id }, logTrace }),
    getAmenity: ({ id, logTrace }) => getById({ id, logTrace }),
    createAmenity: ({ body, logTrace }) => create({ body, logTrace }),
    updateAmenity: ({ id, body, logTrace }) => update({ id, body, logTrace }),
    deleteAmenity: ({ id, logTrace }) => deleteAmenity({ id, logTrace }),
  };
}

module.exports = mobileAmenitiesService;
