const schemas  = require('../schemas');
const handlers = require('../handlers');

/**
 * Dashboard module routes.
 * All routes require a valid Bearer token.
 *
 * GET /dashboard/command-center — Real-Time Operations Command Center (primary)
 * GET /dashboard/metrics        — Aggregated metrics for all modules
 * GET /dashboard/summary        — Summary stats
 * GET /dashboard/stats          — Live KPI hero cards
 */
module.exports = async fastify => {
  fastify.route({
    method:  'GET',
    url:     '/dashboard/command-center',
    schema:  schemas.getCommandCenter,
    handler: handlers.commandCenter(fastify),
  });

  fastify.route({
    method:  'GET',
    url:     '/dashboard/metrics',
    schema:  schemas.getMetrics,
    handler: handlers.metrics(fastify),
  });

  fastify.route({
    method:  'GET',
    url:     '/dashboard/summary',
    schema:  schemas.getSummary,
    handler: handlers.summary(fastify),
  });

  fastify.route({
    method:  'GET',
    url:     '/dashboard/stats',
    schema:  schemas.getStats,
    handler: handlers.stats(fastify),
  });

  fastify.route({
    method:  'GET',
    url:     '/dashboard/resident-view',
    schema: {
      tags: ['DASHBOARD'],
      summary: 'Personalised dashboard for the logged-in owner or tenant',
    },
    handler: handlers.residentView(fastify),
  });

  fastify.route({
    method:  'GET',
    url:     '/dashboard/staff-view',
    schema: {
      tags: ['DASHBOARD'],
      summary: 'Personalised dashboard for the logged-in staff member',
    },
    handler: handlers.staffView(fastify),
  });
};
