const getStats = {
  tags: ['DASHBOARD'],
  summary: 'Get live KPI stats for the dashboard hero cards',
  querystring: {
    type: 'object',
    properties: {
      society_id: { type: 'integer' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        total_units:             { type: 'integer' },
        occupied_units:          { type: 'integer' },
        occupancy_pct:           { type: 'number' },
        total_residents:         { type: 'integer' },
        open_complaints:         { type: 'integer' },
        pending_payments:        { type: 'integer' },
        visitors_today:          { type: 'integer' },
        active_staff:            { type: 'integer' },
        societies_count:         { type: 'integer' },
        blocks_count:            { type: 'integer' },
        total_owners:            { type: 'integer' },
        total_tenants:           { type: 'integer' },
        vacant_units:            { type: 'integer' },
        total_occupants:         { type: 'integer' },
        avg_occupancy_per_unit:  { type: 'number' }
      }
    }
  }
};

module.exports = getStats;
