const CustomError = require('../../../app/errorHandler/CustomError');
const authRepo = require('../../auth/repository/auth');
const getResidentByIdService = require('../../residents/services/getById');
const updateResidentService = require('../../residents/services/update');
const getAllVehiclesService = require('../../residents/services/getAllVehicles');
const getAllPetsService = require('../../residents/services/getAllPets');
const listComplaintsService = require('../../complaints/services/listComplaints');
const getAllNoticesService = require('../../notices/services/getAll');
const getAllInvoicesService = require('../../financials/services/getAllInvoices');
const getAllAmenitiesService = require('../../amenities/services/getAll');
const getAllMeetingsService = require('../../meetings/services/getAll');
const getAllVisitorsService = require('../../visitors/services/getAllVisitors');
const getAllInvitesService = require('../../visitors/services/getAllInvites');
const getAllSosAlertsService = require('../../visitors/services/getAllSosAlerts');
const mobileNotificationsService = require('../notifications/service');
const { aggregate } = require('../common/helpers');

/**
 * Mobile Resident module - pure aggregation layer for the resident-facing app.
 * A resident's own record is resolved via users.resident_id (auth/repository/auth.js
 * findUserById already selects it) - there is no separate "my profile" concept in
 * residents module, so we reuse the existing residents getById/update services
 * exactly as the web app does, just scoped to the caller's own resident_id.
 *
 * Every screen (home, bills, notifications, complaints, amenities, visitors,
 * visitor-form, sos, community, voting, messages, profile) is projected from
 * existing module services/repositories - NO new SQL, repositories, or business
 * logic is introduced here. All resident self-scoping (unit_id/resident_id) is
 * already enforced inside the reused services from the JWT (request.user), so
 * this layer only forwards { user, query } and reshapes into the mobile envelope.
 */
function mobileResidentService(fastify) {
  const { findUserById } = authRepo(fastify);
  const getResidentById = getResidentByIdService(fastify);
  const updateResident = updateResidentService(fastify);
  const getAllVehicles = getAllVehiclesService(fastify);
  const getAllPets = getAllPetsService(fastify);
  const listComplaints = listComplaintsService(fastify);
  const getAllNotices = getAllNoticesService(fastify);
  const getAllInvoices = getAllInvoicesService(fastify);
  const getAllAmenities = getAllAmenitiesService(fastify);
  const getAllMeetings = getAllMeetingsService(fastify);
  const getAllVisitors = getAllVisitorsService(fastify);
  const getAllInvites = getAllInvitesService(fastify);
  const getAllSosAlerts = getAllSosAlertsService(fastify);
  const { getNotifications: getNotificationCenter } = mobileNotificationsService(fastify);

  async function resolveMyResidentId({ user, logTrace }) {
    const knex = await fastify.knex;
    const authUser = await findUserById.call(knex, { id: user.user_id, logTrace });
    if (!authUser?.resident_id) {
      throw CustomError.create({ httpCode: 404, message: 'No resident profile linked to this account', code: 'NOT_FOUND' });
    }
    return authUser.resident_id;
  }

  async function getProfile({ user, logTrace }) {
    const resident_id = await resolveMyResidentId({ user, logTrace });
    return getResidentById({ params: { id: resident_id }, logTrace });
  }

  async function updateProfile({ user, body, logTrace }) {
    const resident_id = await resolveMyResidentId({ user, logTrace });
    return updateResident({ params: { id: resident_id }, body, logTrace });
  }

  async function getDashboard({ user, society_id, logTrace }) {
    const resident_id = await resolveMyResidentId({ user, logTrace });
    const profile = await getResidentById({ params: { id: resident_id }, logTrace });

    const { vehicles, pets, complaints, notices } = await aggregate(
      {
        vehicles: () => getAllVehicles({ filters: { society_id }, logTrace }),
        pets: () => getAllPets({ filters: { society_id }, logTrace }),
        complaints: () => listComplaints({
          query: { society_id, unit_id: profile.unit_id, page_size: 5 },
          user,
          logTrace,
        }),
        notices: () => getAllNotices({ filters: { society_id }, logTrace }),
      },
      { logger: fastify.log, logTrace },
    );

    const myVehicles = (vehicles ?? []).filter(v => v.resident_id === resident_id);
    const myPets = (pets ?? []).filter(p => p.resident_id === resident_id);

    return {
      profile,
      vehicles: myVehicles,
      pets: myPets,
      open_complaints: (complaints?.data ?? []).filter(c => !['RESOLVED', 'CLOSED'].includes(c.status)),
      recent_notices: (notices ?? []).slice(0, 5),
    };
  }

  // ─── Bills: reuse financials/services/getAllInvoices (RESIDENT self-scoped) ──
  async function getBills({ user, society_id, query, logTrace }) {
    const invoices = await getAllInvoices({
      query: { ...query, society_id },
      user,
      logTrace,
    });
    return {
      bills: invoices?.data ?? [],
      pagination: invoices?.meta?.pagination ?? invoices?.meta ?? null,
    };
  }

  // ─── Notifications: reuse the mobile notification center aggregator ─────────
  async function getNotifications({ user, society_id, logTrace }) {
    return getNotificationCenter({ society_id, user, logTrace });
  }

  // ─── Complaints: reuse complaints/services/listComplaints (RESIDENT scoped) ─
  async function getComplaints({ user, society_id, query, logTrace }) {
    const result = await listComplaints({
      query: { ...query, society_id },
      user,
      logTrace,
    });
    return {
      complaints: result?.data ?? [],
      pagination: result?.meta?.pagination ?? result?.meta ?? null,
    };
  }

  // ─── Amenities: reuse amenities/services/getAll (society catalog) ───────────
  async function getAmenities({ society_id, query, logTrace }) {
    const amenities = await getAllAmenities({ filters: { ...query, society_id }, logTrace });
    return { amenities: amenities ?? [] };
  }

  // ─── Visitors: reuse visitors/services/getAllVisitors (unit self-scoped) ────
  async function getVisitors({ user, query, logTrace }) {
    const result = await getAllVisitors({ query: { ...query }, user, logTrace });
    return {
      visitors: result?.data ?? [],
      pagination: result?.meta?.pagination ?? result?.meta ?? null,
    };
  }

  // ─── Visitor pre-registration form: reuse visitors/services/getAllInvites ───
  // The resident's own pending pre-approvals/QR invites back the "pre-register a
  // visitor" screen. No booking/form table exists in this codebase, so the field
  // options are the same enums the web visitor form uses (visitors module schema).
  async function getVisitorForm({ user, query, logTrace }) {
    const invites = await getAllInvites({ query: { ...query }, user, logTrace });
    return {
      visitor_types: ['GUEST', 'DELIVERY', 'CAB', 'SERVICE', 'VENDOR', 'OTHER'],
      pending_invites: invites?.data ?? [],
      pagination: invites?.meta?.pagination ?? invites?.meta ?? null,
    };
  }

  // ─── SOS (active) + SOS history: reuse visitors/services/getAllSosAlerts ────
  async function getSos({ user, query, logTrace }) {
    const result = await getAllSosAlerts({ query: { ...query, status: 'ACTIVE' }, user, logTrace });
    return {
      active_alerts: result?.data ?? [],
      pagination: result?.meta?.pagination ?? result?.meta ?? null,
    };
  }

  async function getSosHistory({ user, query, logTrace }) {
    const result = await getAllSosAlerts({ query: { ...query }, user, logTrace });
    return {
      alerts: result?.data ?? [],
      pagination: result?.meta?.pagination ?? result?.meta ?? null,
    };
  }

  // ─── Community + Messages: reuse notices/services/getAll (announcements) ────
  async function getCommunity({ society_id, query, logTrace }) {
    const notices = await getAllNotices({ filters: { ...query, society_id }, logTrace });
    return { posts: notices ?? [] };
  }

  async function getMessages({ society_id, query, logTrace }) {
    const notices = await getAllNotices({ filters: { ...query, society_id }, logTrace });
    return { messages: notices ?? [] };
  }

  // ─── Voting: reuse meetings/services/getAll (AGM/meetings + resolutions) ────
  async function getVoting({ society_id, query, logTrace }) {
    const meetings = await getAllMeetings({ filters: { ...query, society_id }, logTrace });
    return { meetings: meetings ?? [] };
  }

  return {
    getProfile,
    updateProfile,
    getDashboard,
    getBills,
    getNotifications,
    getComplaints,
    getAmenities,
    getVisitors,
    getVisitorForm,
    getSos,
    getSosHistory,
    getCommunity,
    getMessages,
    getVoting,
  };
}

module.exports = mobileResidentService;
