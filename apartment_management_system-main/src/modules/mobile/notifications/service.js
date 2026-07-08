const commandCenterRepo = require('../../dashboard/repository/commandCenter');
const complianceRepo = require('../../compliance/repository/compliance');
const assetsRepo = require('../../assets/repository/assets');
const visitorsRepo = require('../../visitors/repository/visitors');
const financialsRepo = require('../../financials/repository/financials');
const getAllResidentsService = require('../../residents/services/getAll');
const listComplaintsService = require('../../complaints/services/listComplaints');
const { FINANCE_ROLES, requireRole } = require('../../financials/commons/rbac');
const { aggregate } = require('../common/helpers');

const REMINDER_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30 days - AMC/compliance "expiring soon" horizon
const GENERAL_LIMIT = 10;

function timeAgo(dateInput) {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
  const diffMonth = Math.round(diffDay / 30);
  return `${diffMonth} month${diffMonth === 1 ? '' : 's'} ago`;
}

function sosAlertMeta(alertType) {
  switch (alertType) {
    case 'FIRE': return { icon: 'fire', color: 'red' };
    case 'MEDICAL': return { icon: 'medical', color: 'red' };
    case 'SECURITY_THREAT':
    case 'THEFT':
    case 'VIOLENCE':
    case 'INTRUDER': return { icon: 'security', color: 'red' };
    default: return { icon: 'alert', color: 'red' };
  }
}

// ─── Critical: active SOS / fire / medical / security alerts ─────────────────
function mapSosAlerts(alerts = []) {
  return alerts.map(alert => ({
    id: `sos-${alert.id}`,
    title: `${(alert.alert_type || 'SOS').replace(/_/g, ' ')} Alert${alert.unit_number ? ` — Unit ${alert.unit_number}` : ''}`,
    description: alert.description || alert.resident_name || 'Immediate attention required',
    time: timeAgo(alert.created_at),
    is_read: false,
    action: { label: 'Respond Now', route: `/security/sos/${alert.id}` },
    _timestamp: alert.created_at,
    ...sosAlertMeta(alert.alert_type),
  }));
}

// ─── Important: AMC / asset maintenance due or overdue ──────────────────────
function mapAssetReminders(assets = []) {
  const now = Date.now();
  return assets
    .filter(asset => asset.next_service_date && (new Date(asset.next_service_date).getTime() - now) <= REMINDER_WINDOW_MS)
    .map(asset => {
      const dueDate = new Date(asset.next_service_date);
      const overdue = dueDate.getTime() < now;
      return {
        id: `asset-${asset.id}`,
        title: `${asset.asset_name} Maintenance ${overdue ? 'Overdue' : 'Due Soon'}`,
        description: `${asset.asset_type} • Service due ${dueDate.toISOString().slice(0, 10)}`,
        time: timeAgo(asset.updated_at || asset.created_at),
        icon: 'maintenance',
        color: overdue ? 'red' : 'orange',
        is_read: false,
        action: { label: 'View Asset', route: `/amenities/assets/${asset.id}` },
        _timestamp: asset.updated_at || asset.created_at,
      };
    });
}

// ─── Important: compliance document expiring/expired (AMC/insurance/licence) ─
function mapComplianceReminders(documents = []) {
  const now = Date.now();
  return documents
    .filter(doc => doc.status !== 'valid' || (doc.expiry_date && (new Date(doc.expiry_date).getTime() - now) <= REMINDER_WINDOW_MS))
    .map(doc => ({
      id: `compliance-${doc.id}`,
      title: `${doc.document_name} ${doc.status === 'expired' ? 'Expired' : 'Expiring Soon'}`,
      description: `${doc.document_type}${doc.expiry_date ? ` • Expires ${new Date(doc.expiry_date).toISOString().slice(0, 10)}` : ''}`,
      time: timeAgo(doc.updated_at || doc.created_at),
      icon: 'document',
      color: doc.status === 'expired' ? 'red' : 'orange',
      is_read: false,
      action: { label: 'View Document', route: `/settings/compliance/${doc.id}` },
      _timestamp: doc.updated_at || doc.created_at,
    }));
}

// ─── General: new resident registrations ─────────────────────────────────────
function mapNewResidents(residents = []) {
  return residents.map(resident => ({
    id: `resident-${resident.id}`,
    title: 'New Resident Registered',
    description: `${resident.full_name}${resident.unit_number ? ` • Unit ${resident.unit_number}` : ''}`,
    time: timeAgo(resident.created_at),
    icon: 'user',
    color: 'blue',
    is_read: false,
    action: { label: 'View', route: `/users/residents/${resident.id}` },
    _timestamp: resident.created_at,
  }));
}

// ─── General: visitor check-ins ──────────────────────────────────────────────
function mapVisitorEvents(visitors = []) {
  return visitors
    .filter(visitor => visitor.check_in_at)
    .map(visitor => ({
      id: `visitor-${visitor.id}`,
      title: `Visitor Checked In${visitor.check_out_at ? ' & Out' : ''}`,
      description: `${visitor.visitor_name}${visitor.unit_number ? ` • Unit ${visitor.unit_number}` : ''}`,
      time: timeAgo(visitor.check_out_at || visitor.check_in_at),
      icon: 'visitor',
      color: 'blue',
      is_read: false,
      action: { label: 'View', route: `/security/visitors/${visitor.id}` },
      _timestamp: visitor.check_out_at || visitor.check_in_at,
    }));
}

// ─── General: complaints closed/resolved ─────────────────────────────────────
function mapClosedComplaints(complaints = []) {
  return complaints.map(complaint => ({
    id: `complaint-${complaint.id}`,
    title: 'Complaint Resolved',
    description: `${complaint.title}${complaint.unit_number ? ` • Unit ${complaint.unit_number}` : ''}`,
    time: timeAgo(complaint.resolved_at || complaint.updated_at),
    icon: 'complaint',
    color: 'green',
    is_read: false,
    action: { label: 'View', route: `/complaints/${complaint.id}` },
    _timestamp: complaint.resolved_at || complaint.updated_at,
  }));
}

// ─── General: payments received ──────────────────────────────────────────────
function mapPayments(payments = []) {
  return payments.map(payment => ({
    id: `payment-${payment.id}`,
    title: 'Payment Received',
    description: `₹${Number(payment.amount ?? 0).toLocaleString('en-IN')}${payment.unit_number ? ` • Unit ${payment.unit_number}` : ''}`,
    time: timeAgo(payment.payment_date || payment.created_at),
    icon: 'payment',
    color: 'green',
    is_read: false,
    action: { label: 'View', route: `/reports/payments/${payment.id}` },
    _timestamp: payment.payment_date || payment.created_at,
  }));
}

// ─── General: packages delivered ─────────────────────────────────────────────
function mapDeliveries(deliveries = []) {
  return deliveries
    .filter(delivery => delivery.status === 'DELIVERED')
    .map(delivery => ({
      id: `delivery-${delivery.id}`,
      title: 'Package Delivered',
      description: `${delivery.delivery_type || 'Delivery'}${delivery.tracking_number ? ` • ${delivery.tracking_number}` : ''}`,
      time: timeAgo(delivery.delivered_to_resident_at || delivery.received_at),
      icon: 'package',
      color: 'blue',
      is_read: false,
      action: { label: 'View', route: `/security/deliveries/${delivery.id}` },
      _timestamp: delivery.delivered_to_resident_at || delivery.received_at,
    }));
}

function sortByRecency(items, limit) {
  const sorted = items
    .slice()
    .sort((a, b) => new Date(b._timestamp || 0) - new Date(a._timestamp || 0))
    .map(({ _timestamp, ...item }) => item);
  return limit ? sorted.slice(0, limit) : sorted;
}

/**
 * Mobile Notification Center - pure aggregation layer.
 * Every item is projected from existing repositories/services (no new SQL,
 * no fabricated data). Categories with no real backing data source in this
 * codebase (amenity bookings, staff licence expiry) are intentionally
 * omitted rather than invented.
 *
 * Read state is NOT persisted anywhere: notifications are re-derived from
 * source tables on every request, so there is no notifications table to
 * flag as read. is_read is therefore always false and unread_count always
 * equals the total item count. mark-as-read endpoints accept the request
 * and report success (so mobile clients aren't broken) without writing to
 * any store - see markAsRead/markAllAsRead below.
 */
function mobileNotificationsService(fastify) {
  const { getActiveSosAlerts } = commandCenterRepo(fastify);
  const { findAll: findAllCompliance } = complianceRepo(fastify);
  const { findAll: findAllAssets } = assetsRepo(fastify);
  const { findRecentVisitors, findRecentDeliveries } = visitorsRepo(fastify);
  const { findAllPayments } = financialsRepo(fastify);
  const getAllResidents = getAllResidentsService(fastify);
  const listComplaints = listComplaintsService(fastify);

  async function getNotifications({ society_id, user, logTrace }) {
    const knex = await fastify.knex;

    const {
      sosAlerts, assets, compliance, residents, visitors, deliveries, closedComplaints, payments,
    } = await aggregate(
      {
        sosAlerts: () => getActiveSosAlerts.call(knex, { society_id, logTrace }),
        assets: () => findAllAssets.call(knex, { filters: { society_id }, logTrace }),
        compliance: () => findAllCompliance.call(knex, { filters: { society_id }, logTrace }),
        residents: () => getAllResidents({ query: { society_id, page_size: 5 } }),
        visitors: () => findRecentVisitors.call(knex, { society_id, limit: 5, logTrace }),
        deliveries: () => findRecentDeliveries.call(knex, { society_id, limit: 5, logTrace }),
        closedComplaints: () => listComplaints({ query: { society_id, status: 'CLOSED', page_size: 5 }, user, logTrace }),
        payments: async () => {
          requireRole(FINANCE_ROLES.PAYMENT_READ, user.role);
          return findAllPayments.call(knex, {
            societyId: society_id,
            filters: { status: 'SUCCESS' },
            page: 1,
            pageSize: 5,
            logTrace,
          });
        },
      },
      { logger: fastify.log, logTrace },
    );

    const critical = sortByRecency(mapSosAlerts(sosAlerts));

    const important = sortByRecency([
      ...mapAssetReminders(assets),
      ...mapComplianceReminders(compliance),
    ]);

    const general = sortByRecency([
      ...mapNewResidents(residents?.data),
      ...mapVisitorEvents(visitors),
      ...mapClosedComplaints(closedComplaints?.data),
      ...mapPayments(payments?.data),
      ...mapDeliveries(deliveries),
    ], GENERAL_LIMIT);

    const allCount = critical.length + important.length + general.length;

    return {
      unread_count: allCount,
      tabs: [
        { id: 'all', title: 'All', count: allCount },
        { id: 'critical', title: 'Critical', count: critical.length },
        { id: 'important', title: 'Important', count: important.length },
        { id: 'general', title: 'General', count: general.length },
      ],
      sections: [
        { title: 'Critical Alerts', type: 'critical', items: critical },
        { title: 'Important Reminders', type: 'important', items: important },
        { title: 'General', type: 'general', items: general },
      ],
    };
  }

  async function markAsRead({ id, logTrace }) {
    fastify.log.info({ message: 'mobile notification mark-as-read (no-op, not persisted)', id, logTrace });
    return { id, is_read: true, persisted: false };
  }

  async function markAllAsRead({ logTrace }) {
    fastify.log.info({ message: 'mobile notification mark-all-as-read (no-op, not persisted)', logTrace });
    return { is_read: true, persisted: false };
  }

  return { getNotifications, markAsRead, markAllAsRead };
}

module.exports = mobileNotificationsService;
