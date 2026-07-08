const {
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
  mobileWhatsappIntegrationUpdateHandler,
  mobilePaymentIntegrationGetHandler,
  mobilePaymentIntegrationUpdateHandler,
  mobileNotificationPreferencesGetHandler,
  mobileNotificationPreferencesUpdateHandler,
  mobileThemeGetHandler,
  mobileThemeUpdateHandler,
} = require('./controller');
const {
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
} = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileSettingsIndex, handler: mobileSettingsIndexHandler(fastify) });

  fastify.route({ method: 'GET', url: '/society-profile', schema: getMobileSocietyProfile, handler: mobileSocietyProfileGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/society-profile', schema: putMobileSocietyProfile, handler: mobileSocietyProfileUpdateHandler(fastify) });

  fastify.route({ method: 'GET', url: '/billing', schema: getMobileBilling, handler: mobileBillingGetHandler(fastify) });

  fastify.route({ method: 'GET', url: '/mfa', schema: getMobileMfa, handler: mobileMfaGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/mfa', schema: putMobileMfa, handler: mobileMfaUpdateHandler(fastify) });

  fastify.route({ method: 'GET', url: '/roles', schema: getMobileSettingsRoles, handler: mobileRolesGetHandler(fastify) });

  fastify.route({ method: 'GET', url: '/audit-logs', schema: getMobileAuditLogs, handler: mobileAuditLogsGetHandler(fastify) });

  fastify.route({ method: 'GET', url: '/integrations', schema: getMobileIntegrations, handler: mobileIntegrationsGetHandler(fastify) });
  fastify.route({ method: 'GET', url: '/integrations/whatsapp', schema: getMobileWhatsappIntegration, handler: mobileWhatsappIntegrationGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/integrations/whatsapp', schema: putMobileWhatsappIntegration, handler: mobileWhatsappIntegrationUpdateHandler(fastify) });
  fastify.route({ method: 'GET', url: '/integrations/payment', schema: getMobilePaymentIntegration, handler: mobilePaymentIntegrationGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/integrations/payment', schema: putMobilePaymentIntegration, handler: mobilePaymentIntegrationUpdateHandler(fastify) });

  fastify.route({ method: 'GET', url: '/notification-preferences', schema: getMobileNotificationPreferences, handler: mobileNotificationPreferencesGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/notification-preferences', schema: putMobileNotificationPreferences, handler: mobileNotificationPreferencesUpdateHandler(fastify) });

  fastify.route({ method: 'GET', url: '/theme', schema: getMobileTheme, handler: mobileThemeGetHandler(fastify) });
  fastify.route({ method: 'PUT', url: '/theme', schema: putMobileTheme, handler: mobileThemeUpdateHandler(fastify) });
};
