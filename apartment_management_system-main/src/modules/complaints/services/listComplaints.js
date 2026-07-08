const complaintsRepo = require('../repository/complaints');

function listComplaintsService(fastify) {
  const { findAllComplaints } = complaintsRepo(fastify);

  return async ({ query, user, logTrace }) => {
    fastify.log.info({ message: 'list complaints service', logTrace });
    const knex = await fastify.knex;

    const {
      society_id, status, priority, cat_id,
      sla_breach, escalated, unit_id, assigned_to,
      unit_number, created_date, search,
      block_name, floor, complaint_type,
      assigned,
      page = 1, page_size = 10
    } = query;

    // SUPER_ADMIN can filter by any society_id via query; everyone else uses their own
    const societyId = (user && user.role === 'SUPER_ADMIN')
      ? (society_id ?? user.society_id)
      : (user?.society_id ?? society_id);

    // Self-service account: force-scope to only the caller's own raised complaints,
    // never the whole society's queue, regardless of query params.
    const effectiveResidentId = user?.resident_id ? user.resident_id : undefined;

    return findAllComplaints.call(knex, {
      societyId,
      filters: { status, priority, cat_id, sla_breach, escalated, unit_id, assigned_to, unit_number, created_date, search, block_name, floor, complaint_type, assigned, resident_id: effectiveResidentId },
      page: Number(page),
      pageSize: Number(page_size),
      logTrace
    });
  };
}

module.exports = listComplaintsService;
