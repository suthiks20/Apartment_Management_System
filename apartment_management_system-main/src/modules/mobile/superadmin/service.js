const CustomError = require('../../../app/errorHandler/CustomError');
const getAllSocietiesService = require('../../societies/services/getAll');

/**
 * Mobile Super Admin Dashboard - reuses societies/services/getAll.js, which
 * already returns per-society occupancy/unit stats (see
 * societies/repository/societies.js findAll) - a ready-made cross-society
 * overview, no new SQL. Restricted to SUPER_ADMIN, mirroring the same
 * role-gate pattern used by auth/services/register.js.
 */
function mobileSuperAdminService(fastify) {
  const getAllSocieties = getAllSocietiesService(fastify);

  return async ({ user, logTrace }) => {
    if (user.role !== 'SUPER_ADMIN') {
      throw CustomError.create({ httpCode: 403, message: 'Only SUPER_ADMIN can view this dashboard', code: 'REQUEST_FORBIDDEN' });
    }

    const societies = await getAllSocieties({ logTrace });

    const totals = societies.reduce((acc, s) => ({
      total_societies: acc.total_societies + 1,
      total_blocks: acc.total_blocks + Number(s.total_blocks ?? 0),
      total_units: acc.total_units + Number(s.total_units ?? 0),
      occupied_units: acc.occupied_units + Number(s.occupied_units ?? 0),
    }), {
      total_societies: 0, total_blocks: 0, total_units: 0, occupied_units: 0,
    });

    return {
      summary: {
        ...totals,
        overall_occupancy_pct: totals.total_units > 0
          ? Math.round((totals.occupied_units / totals.total_units) * 100)
          : 0,
      },
      societies,
    };
  };
}

module.exports = mobileSuperAdminService;
