const { errorSchemas } = require('../../../app/commons/schemas/errorSchemas');

const alertItem = {
  type: 'object',
  additionalProperties: true,
  properties: {
    type:        { type: 'string' },
    label:       { type: 'string' },
    unit_number: { type: ['string', 'null'] },
    created_at:  { type: ['string', 'null'] },
  },
};

const alertBucket = {
  type: 'object',
  properties: {
    count: { type: 'integer' },
    items: { type: 'array', items: alertItem },
  },
};

const sosAlert = {
  type: 'object',
  properties: {
    id:            { type: ['string', 'integer'] },
    alert_type:    { type: 'string' },
    description:   { type: ['string', 'null'] },
    status:        { type: 'string' },
    created_at:    { type: 'string' },
    acknowledged_at: { type: ['string', 'null'] },
    unit_number:   { type: ['string', 'null'] },
    resident_name: { type: ['string', 'null'] },
  },
};

const getCommandCenter = {
  tags: ['DASHBOARD'],
  summary: 'Real-Time Operations Command Center',
  description: [
    'Single aggregated payload for the operations command center.',
    'Includes: live SOS alerts, visitor queue, society overview, alert center (critical/high/medium/low),',
    'society health score (0-100), real-time activity feed (last 30 days), and per-block performance.',
  ].join(' '),
  security: [{ bearerAuth: [] }],
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer', description: 'Override society (SUPER_ADMIN only)' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {

            top_section: {
              type: 'object',
              description: 'Always-visible critical counters',
              properties: {
                sos_count:          { type: 'integer' },
                sos_alerts:         { type: 'array', items: sosAlert },
                emergency_events:   { type: 'integer' },
                security_incidents: { type: 'integer' },
                open_complaints:    { type: 'integer' },
                visitor_waiting:    { type: 'integer' },
                active_visitors:    { type: 'integer' },
              },
            },

            society_overview: {
              type: 'object',
              description: 'Live counts calculated from DB',
              properties: {
                total_units:          { type: 'integer' },
                occupied_units:       { type: 'integer' },
                vacant_units:         { type: 'integer' },
                total_residents:      { type: 'integer' },
                total_owners:         { type: 'integer' },
                total_tenants:        { type: 'integer' },
                total_vehicles:       { type: 'integer' },
                total_pets:           { type: 'integer' },
                total_parking_slots:  { type: 'integer' },
                parking_occupied:     { type: 'integer' },
                parking_occupancy_pct: { type: 'number' },
                occupancy_pct:        { type: 'number' },
              },
            },

            alert_center: {
              type: 'object',
              description: 'Prioritised alert panel with four severity levels',
              properties: {
                total:    { type: 'integer' },
                critical: alertBucket,
                high:     alertBucket,
                medium:   alertBucket,
                low:      alertBucket,
              },
            },

            health_score: {
              type: 'object',
              description: 'Composite society health score 0–100',
              properties: {
                score: { type: 'integer', minimum: 0, maximum: 100 },
                grade: { type: 'string', enum: ['Excellent', 'Good', 'Average', 'Poor'] },
                components: {
                  type: 'object',
                  properties: {
                    complaint_health: { type: 'integer' },
                    vacancy_health:   { type: 'integer' },
                    parking_health:   { type: 'integer' },
                    lease_health:     { type: 'integer' },
                    security_health:  { type: 'integer' },
                  },
                },
              },
            },

            activity_feed: {
              type: 'array',
              description: 'Chronological feed of recent events (newest first)',
              items: {
                type: 'object',
                properties: {
                  event_type:  { type: 'string' },
                  label:       { type: 'string' },
                  unit_number: { type: ['string', 'null'] },
                  sub_type:    { type: ['string', 'null'] },
                  timestamp:   { type: ['string', 'null'] },
                },
              },
            },

            block_performance: {
              type: 'array',
              description: 'Per-block aggregated metrics',
              items: {
                type: 'object',
                properties: {
                  block_id:        { type: 'integer' },
                  block_name:      { type: 'string' },
                  total_units:     { type: 'integer' },
                  occupied_units:  { type: 'integer' },
                  vacant_units:    { type: 'integer' },
                  total_residents: { type: 'integer' },
                  total_vehicles:  { type: 'integer' },
                  open_complaints: { type: 'integer' },
                },
              },
            },

            visitor_queue: {
              type: 'object',
              description: 'Visitors waiting for approval/entry',
              properties: {
                pending_count: { type: 'integer' },
                visitors: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id:            { type: 'string' },
                      visitor_name:  { type: 'string' },
                      visitor_type:  { type: ['string', 'null'] },
                      visitor_mobile: { type: ['string', 'null'] },
                      purpose:       { type: ['string', 'null'] },
                      unit_number:   { type: ['string', 'null'] },
                      created_at:    { type: 'string' },
                    },
                  },
                },
              },
            },

          },
        },
      },
    },
    ...errorSchemas,
  },
};

module.exports = getCommandCenter;
