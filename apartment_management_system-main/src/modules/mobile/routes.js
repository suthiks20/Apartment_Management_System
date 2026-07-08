const adminRoutes = require('./admin/routes');
const complaintsRoutes = require('./complaints/routes');
const securityRoutes = require('./security/routes');
const financeRoutes = require('./finance/routes');
const usersRoutes = require('./users/routes');
const notificationsRoutes = require('./notifications/routes');
const residentRoutes = require('./resident/routes');
const visitorsRoutes = require('./visitors/routes');
const amenitiesRoutes = require('./amenities/routes');
const staffRoutes = require('./staff/routes');
const vehiclesRoutes = require('./vehicles/routes');
const noticesRoutes = require('./notices/routes');
const meetingsRoutes = require('./meetings/routes');
const complianceRoutes = require('./compliance/routes');
const superadminRoutes = require('./superadmin/routes');
const settingsRoutes = require('./settings/routes');
const vendorsRoutes = require('./vendors/routes');
const assistantRoutes = require('./assistant/routes');

/**
 * Mobile API Layer - aggregation-only module.
 * Registered under /v1/mobile in src/index.js.
 * Each feature folder (admin, resident, security, ...) registers its own
 * sub-prefix here as it is implemented; no other existing module is touched.
 */
module.exports = async fastify => {
  await fastify.register(adminRoutes, { prefix: '/admin' });
  await fastify.register(complaintsRoutes, { prefix: '/complaints' });
  await fastify.register(securityRoutes, { prefix: '/security' });
  await fastify.register(financeRoutes, { prefix: '/finance' });
  await fastify.register(usersRoutes, { prefix: '/users' });
  await fastify.register(notificationsRoutes, { prefix: '/notifications' });
  await fastify.register(residentRoutes, { prefix: '/resident' });
  await fastify.register(visitorsRoutes, { prefix: '/visitors' });
  await fastify.register(amenitiesRoutes, { prefix: '/amenities' });
  await fastify.register(staffRoutes, { prefix: '/staff' });
  await fastify.register(vehiclesRoutes, { prefix: '/vehicles' });
  await fastify.register(noticesRoutes, { prefix: '/notices' });
  await fastify.register(meetingsRoutes, { prefix: '/meetings' });
  await fastify.register(complianceRoutes, { prefix: '/compliance' });
  await fastify.register(superadminRoutes, { prefix: '/superadmin' });
  await fastify.register(settingsRoutes, { prefix: '/settings' });
  await fastify.register(vendorsRoutes, { prefix: '/vendors' });
  await fastify.register(assistantRoutes, { prefix: '/assistant' });
};
