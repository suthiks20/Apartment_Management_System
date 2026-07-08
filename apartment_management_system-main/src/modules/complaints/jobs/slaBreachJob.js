const slaBreachJob = async (fastify) => {
  const knex = fastify.knex;
  try {
    // Mark breached: unresolved complaints past their SLA deadline
    const updated = await knex('complaints as c')
      .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
      .where(function () {
        this.where('c.is_active', true).orWhereNull('c.is_active');
      })
      .whereRaw(`LOWER(c.status) NOT IN ('resolved', 'closed')`)
      .whereRaw(`
        NOW() > c.created_at + (
          COALESCE(c.sla_hours, cc.sla_hours, 48) || ' hours'
        )::interval
      `)
      .update({
        sla_breach: true,
        updated_at: new Date(),
      });

    // Also mark breached: resolved complaints that took too long
    const updatedResolved = await knex('complaints as c')
      .leftJoin('complaint_categories as cc', 'c.cat_id', 'cc.id')
      .where(function () {
        this.where('c.is_active', true).orWhereNull('c.is_active');
      })
      .whereRaw(`LOWER(c.status) IN ('resolved', 'closed')`)
      .whereNotNull('c.resolved_at')
      .whereRaw(`
        c.resolved_at > c.created_at + (
          COALESCE(c.sla_hours, cc.sla_hours, 48) || ' hours'
        )::interval
      `)
      .update({
        sla_breach: true,
        updated_at: new Date(),
      });

    fastify.log.info({
      message: 'SLA breach job completed',
      updatedOpen: updated,
      updatedResolved: updatedResolved,
    });
  } catch (err) {
    fastify.log.error(err, 'SLA breach job failed');
  }
};

module.exports = slaBreachJob;
