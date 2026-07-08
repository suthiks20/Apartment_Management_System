const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');
const { reuseValidation } = require('../common/schemaHelpers');
const getAuditLogsWeb = require('../../auth/schemas/getAuditLogs');

const envelope = (dataSchema, successCode = 200) => ({
  tags: ['MOBILE'],
  security: [{ bearerAuth: [] }],
  response: {
    [successCode]: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: dataSchema,
      },
    },
    ...errorSchemas,
  },
});

const anyObject = { type: 'object', additionalProperties: true };

const getMobileSettingsIndex = {
  ...envelope(anyObject),
  summary: 'Admin Settings - index',
  description: 'Lists available settings sections; society-profile snapshot and roles_count are real (societies + roles reuse).',
};

const getMobileSocietyProfile = {
  ...envelope(anyObject),
  summary: 'Admin Settings - society profile (get)',
  description: 'Reuses societies/repository/societies.js findById (exported, previously unused by any service).',
  querystring: { type: 'object', properties: { society_id: { type: 'integer' } } },
};

const putMobileSocietyProfile = {
  ...envelope(anyObject),
  summary: 'Admin Settings - society profile (update)',
  description: 'Reuses societies/repository/societies.js updateById.',
  querystring: { type: 'object', properties: { society_id: { type: 'integer' } } },
  body: {
    type: 'object',
    properties: {
      society_name: { type: 'string' },
      address_line1: { type: 'string' },
      address_line2: { type: 'string' },
      city: { type: 'string' },
      state: { type: 'string' },
      pincode: { type: 'string' },
      gst_number: { type: 'string' },
      pan_number: { type: 'string' },
      established_date: { type: 'string', format: 'date' },
      logo_url: { type: 'string' },
    },
  },
};

const getMobileBilling = {
  ...envelope(anyObject),
  summary: 'Admin Settings - billing',
  description: 'No billing/subscription table exists in this schema - returns { available: false }.',
};

const getMobileMfa = {
  ...envelope(anyObject),
  summary: 'Admin Settings - MFA (get)',
  description: 'Reuses auth/services/getUserById.js scoped to the caller\'s own account (users.mfa_enabled is a real column).',
};

const putMobileMfa = {
  ...envelope(anyObject),
  summary: 'Admin Settings - MFA (update)',
  description: 'Reuses auth/services/updateUser.js scoped to the caller\'s own account.',
  body: { type: 'object', required: ['mfa_enabled'], properties: { mfa_enabled: { type: 'boolean' } } },
};

const getMobileSettingsRoles = {
  ...envelope({ type: 'array', items: anyObject }),
  summary: 'Admin Settings - roles',
  description: 'Reuses roles/services/listRoles.js as-is.',
};

const getMobileAuditLogs = reuseValidation(getAuditLogsWeb, {
  summary: 'Admin Settings - audit logs',
  description: 'Reuses auth/services/getAuditLogs.js as-is.',
  dataType: 'array',
});

const getMobileIntegrations = {
  ...envelope(anyObject),
  summary: 'Admin Settings - integrations (index)',
  description: 'No integrations table exists in this schema - returns { available: false } for each provider.',
};

const getMobileWhatsappIntegration = {
  ...envelope(anyObject),
  summary: 'Admin Settings - WhatsApp integration (get)',
  description: 'No integrations table exists - returns { available: false }.',
};

const putMobileWhatsappIntegration = {
  tags: ['MOBILE'],
  security: [{ bearerAuth: [] }],
  summary: 'Admin Settings - WhatsApp integration (update)',
  description: 'Not implemented: no backing table. Returns HTTP 501.',
  body: { type: 'object', additionalProperties: true },
};

const getMobilePaymentIntegration = {
  ...envelope(anyObject),
  summary: 'Admin Settings - payment integration (get)',
  description: 'No integrations table exists - returns { available: false }.',
};

const putMobilePaymentIntegration = {
  tags: ['MOBILE'],
  security: [{ bearerAuth: [] }],
  summary: 'Admin Settings - payment integration (update)',
  description: 'Not implemented: no backing table. Returns HTTP 501.',
  body: { type: 'object', additionalProperties: true },
};

const getMobileNotificationPreferences = {
  ...envelope(anyObject),
  summary: 'Admin Settings - notification preferences (get)',
  description: 'No notification-preferences table exists - returns { available: false }.',
};

const putMobileNotificationPreferences = {
  tags: ['MOBILE'],
  security: [{ bearerAuth: [] }],
  summary: 'Admin Settings - notification preferences (update)',
  description: 'Not implemented: no backing table. Returns HTTP 501.',
  body: { type: 'object', additionalProperties: true },
};

const getMobileTheme = {
  ...envelope(anyObject),
  summary: 'Admin Settings - theme (get)',
  description: 'No theme table exists - returns { available: false }.',
};

const putMobileTheme = {
  tags: ['MOBILE'],
  security: [{ bearerAuth: [] }],
  summary: 'Admin Settings - theme (update)',
  description: 'Not implemented: no backing table. Returns HTTP 501.',
  body: { type: 'object', additionalProperties: true },
};

module.exports = {
  getMobileSettingsIndex,
  getMobileSocietyProfile,
  putMobileSocietyProfile,
  getMobileBilling,
  getMobileMfa,
  putMobileMfa,
  getMobileSettingsRoles,
  getMobileAuditLogs,
  getMobileIntegrations,
  getMobileWhatsappIntegration,
  putMobileWhatsappIntegration,
  getMobilePaymentIntegration,
  putMobilePaymentIntegration,
  getMobileNotificationPreferences,
  putMobileNotificationPreferences,
  getMobileTheme,
  putMobileTheme,
};
