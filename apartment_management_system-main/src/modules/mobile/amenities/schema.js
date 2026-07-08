const { reuseValidation } = require('../common/schemaHelpers');
const getAllAmenities = require('../../amenities/schemas/getAll');
const getAmenitiesById = require('../../amenities/schemas/getById');
const postCreateAmenities = require('../../amenities/schemas/create');
const putUpdateAmenities = require('../../amenities/schemas/update');
const deleteAmenities = require('../../amenities/schemas/delete');

const getMobileAmenitiesList = reuseValidation(getAllAmenities, {
  summary: 'Amenities Booking - catalog list',
  description: 'Reuses amenities/services/getAll.js. No booking/reservation table exists yet - this returns the amenity catalog only.',
  dataType: 'array',
});

const getMobileAmenityById = reuseValidation(getAmenitiesById, {
  summary: 'Amenity detail',
  description: 'Reuses amenities/services/getById.js as-is.',
});

const postMobileAmenity = reuseValidation(postCreateAmenities, {
  summary: 'Amenity Management - create',
  description: 'Reuses amenities/services/create.js as-is.',
  successCode: 201,
});

const putMobileAmenity = reuseValidation(putUpdateAmenities, {
  summary: 'Amenity Management - update',
  description: 'Reuses amenities/services/update.js as-is.',
});

const deleteMobileAmenity = reuseValidation(deleteAmenities, {
  summary: 'Amenity Management - delete',
  description: 'Reuses amenities/services/delete.js as-is.',
});

module.exports = {
  getMobileAmenitiesList,
  getMobileAmenityById,
  postMobileAmenity,
  putMobileAmenity,
  deleteMobileAmenity,
};
