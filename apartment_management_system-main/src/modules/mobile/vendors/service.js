const getAllStaffService = require('../../staff/services/getAll');
const getStaffByIdService = require('../../staff/services/getById');
const createStaffService = require('../../staff/services/create');
const updateStaffService = require('../../staff/services/update');
const deleteStaffService = require('../../staff/services/delete');

const VENDOR_ROLE = 'VENDOR';

/**
 * Mobile Vendor Management - there is no dedicated `vendors` table in this
 * codebase (only a nullable `expenses.vendor_id` FK with no target table).
 * The `staff` table migration is explicitly titled "M6 — Staff & Vendor
 * Management" and its `role` enum already includes VENDOR
 * (staff/schemas/create.js) - so vendors are staff rows with role=VENDOR.
 * This reuses staff/services/*.js verbatim, just scoping to that role, no
 * new table/repository is introduced.
 */
function mobileVendorsService(fastify) {
  const getAll = getAllStaffService(fastify);
  const getById = getStaffByIdService(fastify);
  const create = createStaffService(fastify);
  const update = updateStaffService(fastify);
  const remove = deleteStaffService(fastify);

  return {
    listVendors: async ({ society_id, query, logTrace }) => {
      const staff = await getAll({ filters: { ...query, society_id }, logTrace });
      return (staff ?? []).filter(s => s.role === VENDOR_ROLE);
    },
    getVendor: ({ id, logTrace }) => getById({ id, logTrace }),
    createVendor: ({ body, society_id, logTrace }) => create({
      body: { ...body, society_id, role: VENDOR_ROLE },
      logTrace,
    }),
    updateVendor: ({ id, body, logTrace }) => update({
      id,
      body: { ...body, role: VENDOR_ROLE },
      logTrace,
    }),
    deleteVendor: ({ id, logTrace }) => remove({ id, logTrace }),
  };
}

module.exports = mobileVendorsService;
