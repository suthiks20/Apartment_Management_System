const { reuseValidation } = require('../common/schemaHelpers');
const getAllStaff = require('../../staff/schemas/getAll');
const getStaffById = require('../../staff/schemas/getById');
const postCreateStaff = require('../../staff/schemas/create');
const putUpdateStaff = require('../../staff/schemas/update');
const deleteStaff = require('../../staff/schemas/delete');

const getMobileVendorsList = reuseValidation(getAllStaff, {
  summary: 'Vendor Management - list',
  description: 'Reuses staff/services/getAll.js filtered to role=VENDOR (no separate vendors table exists).',
  dataType: 'array',
});

const getMobileVendorById = reuseValidation(getStaffById, {
  summary: 'Vendor Management - detail',
  description: 'Reuses staff/services/getById.js as-is.',
});

const postMobileVendor = reuseValidation(postCreateStaff, {
  summary: 'Vendor Management - create',
  description: 'Reuses staff/services/create.js as-is; role is forced to VENDOR.',
  successCode: 201,
});

const putMobileVendor = reuseValidation(putUpdateStaff, {
  summary: 'Vendor Management - update',
  description: 'Reuses staff/services/update.js as-is; role is forced to VENDOR.',
});

const deleteMobileVendor = reuseValidation(deleteStaff, {
  summary: 'Vendor Management - delete',
  description: 'Reuses staff/services/delete.js as-is (existing hard-delete behaviour, unchanged).',
});

module.exports = {
  getMobileVendorsList,
  getMobileVendorById,
  postMobileVendor,
  putMobileVendor,
  deleteMobileVendor,
};
