const complaintsRepo = require('../repository/complaints');

function getDashboardService(fastify) {
  const { countByStatus, countSlaBreaches } = complaintsRepo(fastify);

  return async ({ query, user, logTrace }) => {
    const knex = await fastify.knex;

    const society_id = user?.role === 'SUPER_ADMIN'
      ? (query.society_id ?? user?.society_id ?? null)
      : (user?.society_id ?? query.society_id ?? null);

    const baseWhere = function () {
      if (society_id) this.where('society_id', society_id);
      this.where(function () {
        this.where('is_active', true).orWhereNull('is_active');
      });
    };

    const [
      statusCounts,
      slaBreachResult,
      topCategories,
      avgResult,
      criticalResult,
      escalatedResult,
      assignedResult,
      unassignedResult
    ] = await Promise.all([

      countByStatus.call(knex, { societyId: society_id, logTrace }),

      countSlaBreaches.call(knex, { societyId: society_id, logTrace }),

      knex('complaints as c')
        .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
        .where(function () {
          if (society_id) this.where('c.society_id', society_id);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
        })
        .select('cc.category_name')
        .count('c.id as count')
        .groupBy('cc.category_name')
        .orderBy('count', 'desc')
        .limit(5)
        .catch(() => []),

      knex('complaints')
        .where(baseWhere)
        .whereNotNull('resolved_at')
        .select(
          knex.raw(`
            AVG(
              EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600
            ) as avg_hours
          `)
        )
        .first()
        .catch(() => ({ avg_hours: null })),

      knex('complaints')
        .where(baseWhere)
        .whereRaw(`LOWER(priority) = 'critical'`)
        .count('id as total')
        .first()
        .catch(() => ({ total: 0 })),

      knex('complaints as c')
        .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
        .where(function () {
          if (society_id) this.where('c.society_id', society_id);
          this.where(function () {
            this.where('c.is_active', true).orWhereNull('c.is_active');
          });
        })
        .whereRaw(`LOWER(c.status) NOT IN ('resolved','closed')`)
        .whereRaw(`
          cc.escalation_hours IS NOT NULL
          AND c.created_at + (cc.escalation_hours || ' hours')::interval
          < NOW()
        `)
        .count('c.id as total')
        .first()
        .catch(() => ({ total: 0 })),

      knex('complaints')
        .where(baseWhere)
        .whereNotNull('assigned_to')
        .count('id as total')
        .first()
        .catch(() => ({ total: 0 })),

      knex('complaints')
        .where(baseWhere)
        .whereNull('assigned_to')
        .count('id as total')
        .first()
        .catch(() => ({ total: 0 }))
    ]);

    const byStatus = {
      OPEN: 0, ASSIGNED: 0, IN_PROGRESS: 0,
      RESOLVED: 0, CLOSED: 0
    };
    let totalComplaints = 0;

    (statusCounts || []).forEach(row => {
      const key = String(row.status ?? '').toUpperCase();
      const val = Number(row.count || 0);
      byStatus[key] = (byStatus[key] ?? 0) + val;
      totalComplaints += val;
    });

    const slaBreachCount = Number(
      slaBreachResult?.total ?? slaBreachResult?.count ?? 0
    );

    return {
      total_complaints: totalComplaints,
      by_status: byStatus,
      sla_breach_count: slaBreachCount,
      sla_breach_rate: totalComplaints > 0
        ? `${Math.round((slaBreachCount / totalComplaints) * 100)}%`
        : '0%',
      critical_count: Number(criticalResult?.total ?? 0),
      escalated_count: Number(escalatedResult?.total ?? 0),
      assigned_count: Number(assignedResult?.total ?? 0),
      unassigned_count: Number(unassignedResult?.total ?? 0),
      top_categories: (topCategories || []).map(c => ({
        category_name: c.category_name || 'Uncategorized',
        count: Number(c.count || 0)
      })),
      avg_resolution_hours: avgResult?.avg_hours
        ? Math.round(Number(avgResult.avg_hours))
        : null
    };
  };
}

module.exports = getDashboardService;
