const commandCenterService = require('../../dashboard/services/commandCenter');
const getFinanceDashboardService = require('../../financials/services/getFinanceDashboard');
const financialsRepo = require('../../financials/repository/financials');
const staffRepo = require('../../staff/repository/staff');
const { aggregate } = require('../common/helpers');

const QUICK_ACCESS = [
  { title: 'Users', route: '/users' },
  { title: 'Security', route: '/security' },
  { title: 'Reports', route: '/reports' },
  { title: 'Vendors', route: '/vendors' },
  { title: 'Complaints', route: '/complaints' },
  { title: 'Amenities', route: '/amenities' },
  { title: 'Settings', route: '/settings' },
];

/**
 * Mobile Admin Dashboard - pure aggregation layer.
 * Reuses the existing command center + finance dashboard services (no
 * duplicated business logic) and projects only the fields the mobile
 * dashboard screen needs, instead of forwarding their full payloads.
 *
 * pending_approvals is intentionally always empty: there is no admin
 * approval-queue workflow in this codebase (no resident/booking/visitor/
 * amenity approval module - amenity_bookings is an unbuilt TODO table).
 * The only APPROVED/REJECTED state machine that exists is expense
 * approval, which is a different concept ("Pending Expenses", not
 * "Pending Approvals") and must not be mapped here. Wire this up once a
 * real approval workflow is built for the mobile screen.
 */
function mobileAdminDashboardService(fastify) {
  const getCommandCenter = commandCenterService(fastify);
  const getFinanceDashboard = getFinanceDashboardService(fastify);
  const { countActive: countActiveStaff } = staffRepo(fastify);
  const { countDistinctVendors } = financialsRepo(fastify);

  return async ({ society_id, query, user, logTrace }) => {
    const knex = await fastify.knex;

    const {
      operations, finance, active_staff, vendors,
    } = await aggregate(
      {
        operations: () => getCommandCenter({ society_id, logTrace }),
        finance: () => getFinanceDashboard({ query, user, logTrace }),
        active_staff: () => countActiveStaff.call(knex, { society_id, logTrace }),
        vendors: () => countDistinctVendors.call(knex, { societyId: society_id, logTrace }),
      },
      { logger: fastify.log, logTrace },
    );

    const societyOverview = operations?.society_overview || {};
    const topSection = operations?.top_section || {};

    return {
      summary: {
        total_units: Number(societyOverview.total_units ?? 0),
        occupied_units: Number(societyOverview.occupied_units ?? 0),
        vacant_units: Number(societyOverview.vacant_units ?? 0),
        active_staff: Number(active_staff ?? 0),
        vendors: Number(vendors ?? 0),
        open_complaints: Number(topSection.open_complaints ?? 0),
        monthly_income: Number(finance?.payments_this_month ?? 0),
      },
      pending_approvals: [],
      quick_access: QUICK_ACCESS,
    };
  };
}

module.exports = mobileAdminDashboardService;
