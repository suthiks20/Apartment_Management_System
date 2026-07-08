const unitsRepo = require("../repository/units");

function getAllUnitsService(fastify) {

  return async ({
    societyId = null,
    blockId = null,
    unitType = null,
    occupancyStatus = null,
    search = null,
    page = 1,
    pageSize = 99999,
    user,
    logTrace,
  } = {}) => {

    fastify.log.info({
      message: "get all units service",
      logTrace
    });

    // FIXED
    const knex = fastify.knex;

    // For non-super-admin users, prefer the query param society_id; fall back
    // to the JWT society_id only when no query param was provided.
    if (
      user &&
      user.role !== "SUPER_ADMIN"
    ) {
      societyId = societyId || user.society_id;
    }

    societyId =
      societyId !== null &&
      societyId !== undefined
        ? parseInt(societyId, 10)
        : null;

    blockId =
      blockId !== null &&
      blockId !== undefined
        ? parseInt(blockId, 10)
        : null;

    if (Number.isNaN(societyId)) {
      societyId = null;
    }

    if (Number.isNaN(blockId)) {
      blockId = null;
    }

    const limit = Math.max(
      1,
      parseInt(pageSize, 10) || 99999
    );

    const pageNum = Math.max(
      1,
      parseInt(page, 10) || 1
    );

    const offset =
      (pageNum - 1) * limit;

    // IMPORTANT FIX
    // Prevent stale block filters after society switch
    if (societyId && blockId) {

      const validBlock = await knex("blocks")
        .where({
          block_id: blockId,
          society_id: societyId
        })
        .first();

      if (!validBlock) {

        fastify.log.warn({
          message: "Invalid block for selected society",
          societyId,
          blockId,
          logTrace
        });

        return {
          success: true,
          data: [],
          pagination: {
            page: pageNum,
            page_size: limit,
            total: 0
          }
        };
      }
    }

    const repo = unitsRepo(fastify);

    const filters = {
      society_id:
        societyId ?? undefined,

      block_id:
        blockId ?? undefined,

      unit_type:
        unitType || undefined,

      // Map legacy RENTED value from frontend → DB enum value
      occupancy_status:
        occupancyStatus === 'RENTED' ? 'TENANT_OCCUPIED' : (occupancyStatus || undefined),

      search:
        search || undefined,
    };

    fastify.log.info({
      message: "Units filters",
      filters,
      logTrace
    });

    // Fetch rows + total
    const [rows, total] =
      await Promise.all([

        repo.findAllWithJoins.call(
          knex,
          {
            filters,
            limit,
            offset,
            logTrace
          }
        ),

        repo.countWithFilters.call(
          knex,
          {
            filters,
            logTrace
          }
        ),
      ]);

    // Normalize API response
    const data = (rows || []).map((r) => ({

      unit_id:
        r.unit_id,

      unit_number:
        r.unit_number || null,

      floor_number:
        r.floor_number != null ? Number(r.floor_number) : null,

      unit_type:
        r.unit_type || null,

      ownership_type:
        r.ownership_type || null,

      parking_slots:
        r.parking_slots || 0,

      occupancy_status:
        r.occupancy_status === 'TENANT_OCCUPIED' ? 'RENTED' : (r.occupancy_status || null),

      occupant_count:
        r.occupant_count || 0,

      society_id:
        r.society_id || null,

      society_name:
        r.society_name || null,

      block_id:
        r.block_id || null,

      block_name:
        r.block_name || null,

      owner_id:
        r.owner_id || null,

      owner_name:
        r.owner_name || null,

      tenant_id:
        r.tenant_id || null,

      tenant_name:
        r.tenant_name || null,

      is_active:
        r.is_active ?? true
    }));

    return {
      success: true,

      data,

      pagination: {
        page: pageNum,
        page_size: limit,
        total
      }
    };
  };
}

module.exports = getAllUnitsService;