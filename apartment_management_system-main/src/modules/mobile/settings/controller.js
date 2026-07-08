const CustomError = require('../../../app/errorHandler/CustomError');
const mobileSettingsService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

/** Nothing exists to write for features with no backing table - honest 501, not a fake success. */
function notImplementedHandler(feature) {
  return () => async (request, reply) => reply.code(501).send({
    error: true,
    message: `${feature} cannot be updated: no backing table exists in the current database schema.`,
    code: 501,
  });
}

function wrap(fn, successMessage, logMessage) {
  return fastify => async (request, reply) => {
    try {
      const service = mobileSettingsService(fastify);
      const society_id = await resolveSocietyId(fastify, request);
      const data = await fn(service, { request, society_id });
      return reply.code(200).send(mobileSuccessResponse(data, successMessage));
    } catch (error) {
      return handleError(error, request, reply, logMessage);
    }
  };
}

const mobileSettingsIndexHandler = wrap(
  (service, { request, society_id }) => service.getSettingsIndex({ society_id, user: request.user, logTrace: request.logTrace }),
  'Settings fetched successfully', 'Error in mobile settings index handler',
);

const mobileSocietyProfileGetHandler = wrap(
  (service, { society_id, request }) => service.getSocietyProfile({ society_id, logTrace: request.logTrace }),
  'Society profile fetched successfully', 'Error in mobile society profile get handler',
);

const mobileSocietyProfileUpdateHandler = wrap(
  (service, { society_id, request }) => service.updateSocietyProfile({ society_id, body: request.body, logTrace: request.logTrace }),
  'Society profile updated successfully', 'Error in mobile society profile update handler',
);

const mobileBillingGetHandler = wrap(
  service => service.getBilling(),
  'Billing fetched', 'Error in mobile billing get handler',
);

const mobileMfaGetHandler = wrap(
  (service, { request }) => service.getMfa({ user: request.user, logTrace: request.logTrace }),
  'MFA settings fetched successfully', 'Error in mobile mfa get handler',
);

const mobileMfaUpdateHandler = wrap(
  (service, { request }) => service.updateMfa({ user: request.user, body: request.body, logTrace: request.logTrace }),
  'MFA settings updated successfully', 'Error in mobile mfa update handler',
);

const mobileRolesGetHandler = wrap(
  (service, { society_id, request }) => service.getRoles({ society_id, logTrace: request.logTrace }),
  'Roles fetched successfully', 'Error in mobile settings roles handler',
);

const mobileAuditLogsGetHandler = wrap(
  (service, { request }) => service.getAuditLogsList({ query: request.query, user: request.user, logTrace: request.logTrace }),
  'Audit logs fetched successfully', 'Error in mobile audit logs handler',
);

const mobileIntegrationsGetHandler = wrap(
  service => service.getIntegrations(),
  'Integrations fetched', 'Error in mobile integrations get handler',
);

const mobileWhatsappIntegrationGetHandler = wrap(
  service => service.getWhatsappIntegration(),
  'WhatsApp integration fetched', 'Error in mobile whatsapp integration get handler',
);

const mobilePaymentIntegrationGetHandler = wrap(
  service => service.getPaymentIntegration(),
  'Payment integration fetched', 'Error in mobile payment integration get handler',
);

const mobileNotificationPreferencesGetHandler = wrap(
  service => service.getNotificationPreferences(),
  'Notification preferences fetched', 'Error in mobile notification preferences get handler',
);

const mobileThemeGetHandler = wrap(
  service => service.getTheme(),
  'Theme fetched', 'Error in mobile theme get handler',
);

module.exports = {
  mobileSettingsIndexHandler,
  mobileSocietyProfileGetHandler,
  mobileSocietyProfileUpdateHandler,
  mobileBillingGetHandler,
  mobileMfaGetHandler,
  mobileMfaUpdateHandler,
  mobileRolesGetHandler,
  mobileAuditLogsGetHandler,
  mobileIntegrationsGetHandler,
  mobileWhatsappIntegrationGetHandler,
  mobilePaymentIntegrationGetHandler,
  mobileNotificationPreferencesGetHandler,
  mobileThemeGetHandler,
  mobileWhatsappIntegrationUpdateHandler: notImplementedHandler('WhatsApp integration'),
  mobilePaymentIntegrationUpdateHandler: notImplementedHandler('Payment gateway integration'),
  mobileNotificationPreferencesUpdateHandler: notImplementedHandler('Notification preferences'),
  mobileThemeUpdateHandler: notImplementedHandler('Theme preference'),
};
