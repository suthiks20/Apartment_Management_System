const schemas  = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {

  // DEV MOCK — remove when M11 auth is built
  fastify.addHook('preHandler', async (request) => {
    if (!request.user) {
      request.user = {
        user_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        role: 'ADMIN',
        society_id: 1
      };
    }
  });

  // Dashboard — registered before /:id to prevent route shadowing
  fastify.route({ method: "GET",  url: "/visitors/dashboard",             schema: schemas.getVisitorDashboard,   handler: handlers.getVisitorDashboard(fastify) });

  // Visitor Invites — registered before /:id
  fastify.route({ method: "POST", url: "/visitors/invites",               schema: schemas.createInvite,          handler: handlers.createInvite(fastify) });
  fastify.route({ method: "GET",  url: "/visitors/invites",               schema: schemas.getAllInvites,          handler: handlers.getAllInvites(fastify) });
  fastify.route({ method: "PUT",  url: "/visitors/invites/:id/revoke",    schema: schemas.revokeInvite,          handler: handlers.revokeInvite(fastify) });

  // Visitor CRUD & Gate Operations
  fastify.route({ method: "POST", url: "/visitors",                       schema: schemas.createVisitor,         handler: handlers.createVisitor(fastify) });
  fastify.route({ method: "GET",  url: "/visitors",                       schema: schemas.getAllVisitors,         handler: handlers.getAllVisitors(fastify) });
  fastify.route({ method: "GET",  url: "/visitors/:id",                   schema: schemas.getVisitorById,        handler: handlers.getVisitorById(fastify) });
  fastify.route({ method: "PUT",  url: "/visitors/:id/checkin",           schema: schemas.checkIn,               handler: handlers.checkIn(fastify) });
  fastify.route({ method: "PUT",  url: "/visitors/:id/checkout",          schema: schemas.checkOut,              handler: handlers.checkOut(fastify) });

  // Recurring Visitor Passes
  fastify.route({ method: "POST", url: "/visitor-passes",                 schema: schemas.createRecurringPass,   handler: handlers.createRecurringPass(fastify) });
  fastify.route({ method: "GET",  url: "/visitor-passes",                 schema: schemas.getAllPasses,           handler: handlers.getAllPasses(fastify) });
  fastify.route({ method: "PUT",  url: "/visitor-passes/:id/deactivate",  schema: schemas.deactivatePass,        handler: handlers.deactivatePass(fastify) });
  fastify.route({ method: "PUT",  url: "/visitor-passes/:id",            schema: schemas.updatePass,          handler: handlers.updatePass(fastify) });
  // Check-in using a visitor pass QR (creates a visitor record and checks them in)
  fastify.route({ method: "POST", url: "/visitor-passes/:id/checkin",    schema: { tags: ['VISITOR_PASSES'], params: { type: 'object', properties: { id: { type: 'string' } } }, body: { type: 'object', additionalProperties: false, properties: { society_id: { type: 'integer' } } }, response: { 200: { type: 'object', additionalProperties: true } } }, handler: handlers.checkInPass(fastify) });

  // Delivery Management
  fastify.route({ method: "POST", url: "/delivery-entries",               schema: schemas.createDelivery,        handler: handlers.createDelivery(fastify) });
  fastify.route({ method: "GET",  url: "/delivery-entries",               schema: schemas.getAllDeliveries,       handler: handlers.getAllDeliveries(fastify) });
  fastify.route({ method: "PUT",  url: "/delivery-entries/:id/delivered", schema: schemas.markDelivered,         handler: handlers.markDelivered(fastify) });

  // SOS Alerts
  fastify.route({ method: "POST", url: "/sos-alerts",                       schema: schemas.createSosAlert,    handler: handlers.createSosAlert(fastify) });
  fastify.route({ method: "GET",  url: "/sos-alerts",                       schema: schemas.getAllSosAlerts,    handler: handlers.getAllSosAlerts(fastify) });
  fastify.route({ method: "PUT",  url: "/sos-alerts/:id/acknowledge",       schema: { tags: ['SOS_ALERTS'], params: { type: 'object', properties: { id: { type: 'string' } } }, response: { 200: { type: 'object', additionalProperties: true } } }, handler: handlers.acknowledgeSosAlert(fastify) });
  fastify.route({ method: "PUT",  url: "/sos-alerts/:id/resolve",           schema: schemas.resolveSosAlert,   handler: handlers.resolveSosAlert(fastify) });

  // PATROL QR Points
  fastify.route({ method: "POST", url: "/patrol/qr-points",                   schema: schemas.createQrPoint,      handler: handlers.createQrPoint(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/qr-points",                   schema: schemas.getAllQrPoints,     handler: handlers.getAllQrPoints(fastify) });
  fastify.route({ method: "PUT",  url: "/patrol/qr-points/:id/regenerate",    schema: schemas.regenerateQrPoint,  handler: handlers.regenerateQrPoint(fastify) });

  // PATROL Sessions
  fastify.route({ method: "POST", url: "/patrol/sessions",                    schema: schemas.startPatrol,        handler: handlers.startPatrol(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/sessions/active",             schema: schemas.getActivePatrol,    handler: handlers.getActivePatrol(fastify) });
  fastify.route({ method: "POST", url: "/patrol/sessions/:id/scan",           schema: schemas.submitScan,         handler: handlers.submitScan(fastify) });
  fastify.route({ method: "PUT",  url: "/patrol/sessions/:id/pause",          schema: schemas.pausePatrol,        handler: handlers.pausePatrol(fastify) });
  fastify.route({ method: "PUT",  url: "/patrol/sessions/:id/resume",         schema: schemas.resumePatrol,       handler: handlers.resumePatrol(fastify) });
  fastify.route({ method: "PUT",  url: "/patrol/sessions/:id/end",            schema: schemas.endPatrol,          handler: handlers.endPatrol(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/sessions/:id",                schema: schemas.getPatrolSession,   handler: handlers.getPatrolSession(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/sessions/:id/logs",           schema: schemas.getPatrolScanLogs,  handler: handlers.getPatrolScanLogs(fastify) });

  // PATROL Admin
  fastify.route({ method: "GET",  url: "/patrol/dashboard",                   schema: schemas.getPatrolDashboard, handler: handlers.getPatrolDashboard(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/history",                     schema: schemas.getPatrolHistory,   handler: handlers.getPatrolHistory(fastify) });
  fastify.route({ method: "GET",  url: "/patrol/fraud-flags",                 schema: schemas.getFraudFlags,      handler: handlers.getFraudFlags(fastify) });
};
