const getVisitorDashboardService = require('../../visitors/services/getVisitorDashboard');
const getAllSosAlertsService = require('../../visitors/services/getAllSosAlerts');
const getPatrolDashboardService = require('../../visitors/services/getPatrolDashboard');
const checkInService = require('../../visitors/services/checkIn');
const checkOutService = require('../../visitors/services/checkOut');
const verifyResidentQRService = require('../../residents/services/verifyResidentQR');
const { aggregate } = require('../common/helpers');

/**
 * Mobile Security Scanner - thin wrappers over the existing visitor
 * check-in/check-out flows and the resident QR verifier. No new
 * validation/business logic: same services the web guard panel uses.
 */
function mobileSecurityScannerService(fastify) {
  const checkIn = checkInService(fastify);
  const checkOut = checkOutService(fastify);
  const verifyResidentQR = verifyResidentQRService(fastify);

  return {
    scanVisitorCheckIn: ({ params, body, user, logTrace }) => checkIn({ params, body, user, logTrace }),
    scanVisitorCheckOut: ({ params, query, user, logTrace }) => checkOut({ params, query, user, logTrace }),
    scanResidentQr: ({ qr_payload, logTrace }) => verifyResidentQR({ qr_payload, logTrace }),
  };
}

/**
 * Mobile Security Dashboard - pure aggregation layer.
 * Reuses visitors/services/getVisitorDashboard.js (visitor/delivery/SOS
 * counters), visitors/services/getAllSosAlerts.js (active alert list) and
 * visitors/services/getPatrolDashboard.js (patrol counters + recent log).
 * No new SQL: there is currently no "vehicles today" counter anywhere in the
 * visitors module, so that field is intentionally omitted here (flagged
 * separately, not invented).
 */
function mobileSecurityDashboardService(fastify) {
  const getVisitorDashboard = getVisitorDashboardService(fastify);
  const getAllSosAlerts = getAllSosAlertsService(fastify);
  const getPatrolDashboard = getPatrolDashboardService(fastify);

  return async ({ query, user, logTrace }) => {
    const { visitors, sos, patrol } = await aggregate(
      {
        visitors: () => getVisitorDashboard({ query, user, logTrace }),
        sos: () => getAllSosAlerts({ query: { ...query, status: 'ACTIVE', page_size: 20 }, user, logTrace }),
        patrol: () => getPatrolDashboard({ query, user, logTrace }),
      },
      { logger: fastify.log, logTrace },
    );

    const counts = visitors?.data?.counts ?? {};
    const sosList = sos?.data?.data ?? sos?.data ?? [];

    return {
      visitors_today: counts.today_visitor_count ?? 0,
      active_visitors: counts.active_visitors ?? 0,
      pending_visitors: counts.pending_visitors ?? 0,
      delivery_pending_count: counts.delivery_pending_count ?? 0,
      active_alerts_count: counts.active_sos_count ?? 0,
      active_alerts: sosList,
      recent_visitors: visitors?.data?.recent_visitors ?? [],
      recent_deliveries: visitors?.data?.recent_deliveries ?? [],
      patrol: {
        total_qr_points: patrol?.data?.total_qr_points ?? 0,
        active_patrols: patrol?.data?.active_patrols ?? 0,
        completed_today: patrol?.data?.completed_today ?? 0,
        incomplete_today: patrol?.data?.incomplete_today ?? 0,
        abandoned_today: patrol?.data?.abandoned_today ?? 0,
        unreviewed_fraud_flags: patrol?.data?.unreviewed_fraud_flags ?? 0,
        recent_patrols: patrol?.data?.recent_patrols ?? [],
      },
    };
  };
}

module.exports = mobileSecurityDashboardService;
module.exports.mobileSecurityScannerService = mobileSecurityScannerService;
