const exportResidentsService = require('../services/export');

function exportResidentsHandler(fastify) {
  const exportResidents = exportResidentsService(fastify);

  return async (request, reply) => {
    const { logTrace } = request;
    const user = request.user;
    const selfScoped = Boolean(user?.resident_id);
    const effectiveSocietyId = Number(request.query?.society_id ?? user?.society_id ?? 1);
    const effectiveUnitId = selfScoped ? user.unit_id : (request.query?.unit_id ?? undefined);

    const rows = await exportResidents({ society_id: effectiveSocietyId, unit_id: effectiveUnitId, logTrace });

    const headers = [
      'full_name', 'mobile_primary', 'email', 'block_name', 'unit_number',
      'floor_number', 'resident_type', 'move_in_date', 'move_out_date',
      'is_active'
    ];

    const escape = (v) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };

    const csv = [
      headers.join(','),
      ...rows.map(r => headers.map(h => escape(r[h])).join(','))
    ].join('\r\n');

    const date = new Date().toISOString().slice(0, 10);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="residents_${date}.csv"`)
      .send(csv);
  };
}

module.exports = exportResidentsHandler;
