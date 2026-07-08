const CustomError = require('../../../app/errorHandler/CustomError');
const societiesRepo = require('../../societies/repository/societies');
const listRolesService = require('../../roles/services/listRoles');
const getAuditLogsService = require('../../auth/services/getAuditLogs');
const getUserByIdService = require('../../auth/services/getUserById');
const updateUserService = require('../../auth/services/updateUser');
const { aggregate } = require('../common/helpers');

/**
 * Mobile Admin Settings - reuses:
 *  - societies/repository/societies.js findById/updateById (exported, unused
 *    by any service yet - not a new repository method)
 *  - roles/services/listRoles.js
 *  - auth/services/getAuditLogs.js
 *  - auth/services/getUserById.js + updateUser.js, scoped to the caller's own
 *    account, for the MFA toggle (users.mfa_enabled is a real column)
 *
 * Billing/subscription, WhatsApp/payment integrations, notification
 * preferences and theme have NO backing table anywhere in this schema.
 * Per this task's explicit "do not modify database schema" / "do not
 * invent data" constraints, those are surfaced honestly as unavailable
 * rather than fabricated - see UNAVAILABLE_FEATURES below.
 */
function unavailable(feature) {
  return {
    available: false,
    feature,
    message: `${feature} is not configured: no backing table exists in the current database schema. Requires a migration to implement.`,
  };
}

function mobileSettingsService(fastify) {
  const societies = societiesRepo(fastify);
  const listRoles = listRolesService(fastify);
  const getAuditLogs = getAuditLogsService(fastify);
  const getAuthUserById = getUserByIdService(fastify);
  const updateAuthUser = updateUserService(fastify);

  async function getSettingsIndex({ society_id, user, logTrace }) {
    const knex = await fastify.knex;
    const { society, roles } = await aggregate(
      {
        society: () => societies.findById.call(knex, { id: society_id, logTrace }),
        roles: () => listRoles({ societyId: society_id, logTrace }),
      },
      { logger: fastify.log, logTrace },
    );

    return {
      society_profile: society ? { society_id: society.society_id, society_name: society.society_name } : null,
      roles_count: roles?.length ?? 0,
      sections: [
        'society-profile', 'billing', 'mfa', 'roles', 'audit-logs',
        'integrations', 'notification-preferences', 'theme',
      ],
    };
  }

  async function getSocietyProfile({ society_id, logTrace }) {
    const knex = await fastify.knex;
    const society = await societies.findById.call(knex, { id: society_id, logTrace });
    if (!society) throw CustomError.create({ httpCode: 404, message: 'Society not found', code: 'NOT_FOUND' });
    return society;
  }

  async function updateSocietyProfile({ society_id, body, logTrace }) {
    const knex = await fastify.knex;
    const allowed = ['society_name', 'address_line1', 'address_line2', 'city', 'state', 'pincode',
      'gst_number', 'pan_number', 'established_date', 'logo_url'];
    const input = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));
    return societies.updateById.call(knex, { id: society_id, input, logTrace });
  }

  async function getBilling() {
    return unavailable('Billing/subscription');
  }

  async function getMfa({ user, logTrace }) {
    const authUser = await getAuthUserById({ params: { id: user.user_id }, callerRole: user.role, callerSocietyId: user.society_id, logTrace });
    return { mfa_enabled: !!authUser.mfa_enabled };
  }

  async function updateMfa({ user, body, logTrace }) {
    const updated = await updateAuthUser({
      params: { id: user.user_id },
      body: { mfa_enabled: !!body.mfa_enabled },
      callerRole: user.role,
      callerSocietyId: user.society_id,
      callerUserId: user.user_id,
      logTrace,
    });
    return { mfa_enabled: !!updated.mfa_enabled };
  }

  async function getRoles({ society_id, logTrace }) {
    return listRoles({ societyId: society_id, logTrace });
  }

  async function getAuditLogsList({ query, user, logTrace }) {
    return getAuditLogs({ query, callerRole: user.role, callerSocietyId: user.society_id, logTrace });
  }

  async function getIntegrations() {
    return {
      whatsapp: unavailable('WhatsApp integration'),
      payment: unavailable('Payment gateway integration'),
    };
  }

  async function getWhatsappIntegration() {
    return unavailable('WhatsApp integration');
  }

  async function getPaymentIntegration() {
    return unavailable('Payment gateway integration');
  }

  async function getNotificationPreferences() {
    return unavailable('Notification preferences');
  }

  async function getTheme() {
    return unavailable('Theme preference');
  }

  return {
    getSettingsIndex,
    getSocietyProfile,
    updateSocietyProfile,
    getBilling,
    getMfa,
    updateMfa,
    getRoles,
    getAuditLogsList,
    getIntegrations,
    getWhatsappIntegration,
    getPaymentIntegration,
    getNotificationPreferences,
    getTheme,
  };
}

module.exports = mobileSettingsService;
module.exports.unavailable = unavailable;
