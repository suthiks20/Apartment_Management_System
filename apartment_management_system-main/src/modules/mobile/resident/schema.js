const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const envelope = dataSchema => ({
  type: 'object',
  properties: {
    success: { type: 'boolean' },
    message: { type: 'string' },
    data: dataSchema,
  },
});

// Every resident screen returns the mobile envelope with a free-form `data`
// object (additionalProperties: true) so Fastify never strips fields projected
// from the reused module services.
const listQuerystring = {
  type: 'object',
  additionalProperties: true,
  properties: {
    society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    page: { type: 'integer' },
    page_size: { type: 'integer' },
    pageSize: { type: 'integer' },
    status: { type: 'string' },
  },
};

const readEnvelope = (summary, description) => ({
  tags: ['MOBILE'],
  summary,
  description,
  security: [{ bearerAuth: [] }],
  querystring: listQuerystring,
  response: {
    200: envelope({ type: 'object', additionalProperties: true }),
    ...errorSchemas,
  },
});

const getMobileResidentDashboard = {
  tags: ['MOBILE'],
  summary: 'Resident Dashboard (aggregated)',
  description: [
    'Resident-facing dashboard for the logged-in resident (resolved via users.resident_id).',
    'Reuses residents/services/getById, getAllVehicles, getAllPets, complaints/services/listComplaints',
    'and notices/services/getAll. Pure aggregation - no new business logic.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: { society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' } },
  },
  response: {
    200: envelope({ type: 'object', additionalProperties: true }),
    ...errorSchemas,
  },
};

const getMobileResidentHome = readEnvelope(
  'Resident Home (aggregated)',
  'Home screen for the logged-in resident. Same aggregation as the dashboard '
    + '(residents/complaints/notices services) - pure reuse, no new business logic.',
);

const getMobileResidentBills = readEnvelope(
  'Resident Bills',
  'Reuses financials/services/getAllInvoices.js, self-scoped to the resident (users.resident_id).',
);

const getMobileResidentNotifications = readEnvelope(
  'Resident Notifications',
  'Reuses the mobile notification-center aggregator (mobile/notifications/service.js).',
);

const getMobileResidentComplaints = readEnvelope(
  'Resident Complaints',
  'Reuses complaints/services/listComplaints.js, self-scoped to the caller\'s own complaints.',
);

const getMobileResidentAmenities = readEnvelope(
  'Resident Amenities',
  'Reuses amenities/services/getAll.js (society amenity catalog).',
);

const getMobileResidentVisitors = readEnvelope(
  'Resident Visitors',
  'Reuses visitors/services/getAllVisitors.js, self-scoped to the caller\'s unit.',
);

const getMobileResidentVisitorForm = readEnvelope(
  'Resident Visitor Pre-registration Form',
  'Reuses visitors/services/getAllInvites.js (resident\'s pending pre-approvals) plus static visitor-type options.',
);

const getMobileResidentSos = readEnvelope(
  'Resident SOS (active alerts)',
  'Reuses visitors/services/getAllSosAlerts.js (status=ACTIVE), self-scoped to the caller\'s unit/resident.',
);

const getMobileResidentSosHistory = readEnvelope(
  'Resident SOS History',
  'Reuses visitors/services/getAllSosAlerts.js, self-scoped to the caller\'s unit/resident.',
);

const getMobileResidentCommunity = readEnvelope(
  'Resident Community Feed',
  'Reuses notices/services/getAll.js (society announcements/community posts).',
);

const getMobileResidentVoting = readEnvelope(
  'Resident Voting',
  'Reuses meetings/services/getAll.js (AGM/meetings and resolutions).',
);

const getMobileResidentMessages = readEnvelope(
  'Resident Messages',
  'Reuses notices/services/getAll.js (society messages/announcements addressed to residents).',
);

const getMobileResidentProfile = {
  tags: ['MOBILE'],
  summary: 'Resident Profile (self)',
  description: 'Reuses residents/services/getById.js scoped to the caller\'s own resident_id.',
  security: [{ bearerAuth: [] }],
  response: {
    200: envelope({ type: 'object', additionalProperties: true }),
    ...errorSchemas,
  },
};

const putMobileResidentProfile = {
  tags: ['MOBILE'],
  summary: 'Update Resident Profile (self)',
  description: 'Reuses residents/services/update.js scoped to the caller\'s own resident_id.',
  security: [{ bearerAuth: [] }],
  body: {
    type: 'object',
    properties: {
      full_name: { type: 'string' },
      mobile_primary: { type: 'string' },
      mobile_secondary: { type: 'string' },
      email: { type: 'string', format: 'email' },
    },
  },
  response: {
    200: envelope({ type: 'object', additionalProperties: true }),
    ...errorSchemas,
  },
};

module.exports = {
  getMobileResidentDashboard,
  getMobileResidentHome,
  getMobileResidentBills,
  getMobileResidentNotifications,
  getMobileResidentComplaints,
  getMobileResidentAmenities,
  getMobileResidentVisitors,
  getMobileResidentVisitorForm,
  getMobileResidentSos,
  getMobileResidentSosHistory,
  getMobileResidentCommunity,
  getMobileResidentVoting,
  getMobileResidentMessages,
  getMobileResidentProfile,
  putMobileResidentProfile,
};
