const { logQuery } = require("../../../app/commons/helpers");
const { UNIT } = require("../commons/constants");

function unitsRepo(fastify) {

  async function createOne({
    input,
    logTrace
  }) {

    const knex = this;

    const query = knex(UNIT.NAME)
      .insert(input)
      .returning("*");

    logQuery({
      logger: fastify.log,
      query,
      context: "Create Unit",
      logTrace
    });

    const response = await query;

    return response[0];
  }

  async function findAllWithJoins({
    filters = {},
    limit = 100,
    offset = 0,
    logTrace
  }) {

    const knex = this;

    const query = knex("units as u")

      .leftJoin(
        "blocks as b",
        "u.block_id",
        "b.block_id"
      )

      .leftJoin(
        "societies as s",
        "u.society_id",
        "s.society_id"
      )

      // OWNER JOIN — only active owners; inactive owners have rented out their unit
      .leftJoin(
        knex.raw(`
          LATERAL (
            SELECT
              r.resident_id AS id,
              r.full_name
            FROM residents r
            WHERE
              r.unit_id = u.unit_id
              AND r.resident_type = 'OWNER'
              AND r.is_active = true
              AND r.deleted_at IS NULL
            ORDER BY r.created_at DESC
            LIMIT 1
          ) owner ON true
        `)
      )

      // TENANT JOIN — fixed: r.resident_id AS id
      .leftJoin(
        knex.raw(`
          LATERAL (
            SELECT
              r.resident_id AS id,
              r.full_name
            FROM residents r
            WHERE
              r.unit_id = u.unit_id
              AND r.resident_type = 'TENANT'
              AND r.is_active = true
              AND r.deleted_at IS NULL
            ORDER BY r.created_at DESC
            LIMIT 1
          ) tenant ON true
        `)
      )

      .distinct(
        "u.unit_id"
      )

      .select(
        "u.unit_id",
        "u.unit_number",
        "u.floor_number",
        "u.unit_type",
        "u.ownership_type",
        "u.parking_slots",
        "u.is_active",
        "u.occupancy_status",
        "u.occupant_count",
        "u.society_id",
        "u.block_id",

        "b.block_name",

        "s.society_name",

        "owner.id as owner_id",
        "owner.full_name as owner_name",

        "tenant.id as tenant_id",
        "tenant.full_name as tenant_name"
      )

      .whereNull("u.deleted_at");

    // SOCIETY FILTER
    if (filters.society_id !== undefined) {

      query.where(
        "u.society_id",
        filters.society_id
      );
    }

    // BLOCK FILTER
    if (filters.block_id !== undefined) {

      query.where(
        "u.block_id",
        filters.block_id
      );
    }

    // OCCUPANCY
    if (filters.occupancy_status) {

      query.where(
        "u.occupancy_status",
        filters.occupancy_status
      );
    }

    // UNIT TYPE
    if (filters.unit_type) {

      query.where(
        "u.unit_type",
        filters.unit_type
      );
    }

    // ACTIVE
    if (
      typeof filters.is_active !==
      "undefined"
    ) {

      query.where(
        "u.is_active",
        filters.is_active
      );
    }

    // SEARCH
    if (filters.search) {

      const term =
        `%${filters.search}%`;

      query.where(function () {

        this.whereILike(
          "u.unit_number",
          term
        )

        .orWhereILike(
          "b.block_name",
          term
        )

        .orWhereILike(
          "owner.full_name",
          term
        )

        .orWhereILike(
          "tenant.full_name",
          term
        );
      });
    }

    query
      .orderBy(
        "b.block_name",
        "asc"
      )
      .orderBy(
        "u.unit_number",
        "asc"
      )
      .limit(limit)
      .offset(offset);

    logQuery({
      logger: fastify.log,
      query,
      context: "Find All Units",
      logTrace
    });

    return await query;
  }

  async function countWithFilters({
    filters = {},
    logTrace
  }) {

    const knex = this;

    const query = knex("units as u")

      .leftJoin(
        "blocks as b",
        "u.block_id",
        "b.block_id"
      )

      .countDistinct(
        "u.unit_id as total"
      )

      .whereNull("u.deleted_at");

    // SOCIETY
    if (filters.society_id !== undefined) {

      query.where(
        "u.society_id",
        filters.society_id
      );
    }

    // BLOCK
    if (filters.block_id !== undefined) {

      query.where(
        "u.block_id",
        filters.block_id
      );
    }

    // OCCUPANCY
    if (filters.occupancy_status) {

      query.where(
        "u.occupancy_status",
        filters.occupancy_status
      );
    }

    // TYPE
    if (filters.unit_type) {

      query.where(
        "u.unit_type",
        filters.unit_type
      );
    }

    // SEARCH
    if (filters.search) {

      const term =
        `%${filters.search}%`;

      query.where(function () {

        this.whereILike(
          "u.unit_number",
          term
        )

        .orWhereILike(
          "b.block_name",
          term
        );
      });
    }

    logQuery({
      logger: fastify.log,
      query,
      context: "Count Units",
      logTrace
    });

    const result =
      await query.first();

    return Number(
      result?.total || 0
    );
  }

  async function findByIdWithResidents({
    id,
    logTrace
  }) {

    const knex = this;

    const unit = await knex(
      "units as u"
    )

      .leftJoin(
        "blocks as b",
        "u.block_id",
        "b.block_id"
      )

      .leftJoin(
        "societies as s",
        "u.society_id",
        "s.society_id"
      )

      .select(
        "u.unit_id",
        "u.unit_number",
        "u.floor_number",
        "u.unit_type",
        "u.ownership_type",
        "u.parking_slots",
        "u.is_active",
        "u.occupancy_status",
        "u.occupant_count",
        "u.society_id",
        "u.block_id",

        "b.block_name",
        "s.society_name"
      )

      .where(
        "u.unit_id",
        id
      )

      .whereNull(
        "u.deleted_at"
      )

      .first();

    if (!unit) {
      return null;
    }

    // fixed: resident_id as id
    const residents =
      await knex("residents")

        .select(
          knex.raw("resident_id::text AS id"),
          "full_name",
          "resident_type",
          "mobile_primary",
          "email",
          "move_in_date",
          "move_out_date",
          "is_active"
        )

        .where({
          unit_id: id
        })

        .whereNull(
          "deleted_at"
        )

        .orderBy(
          "resident_type"
        );

    return {
      ...unit,
      residents
    };
  }

  async function updateById({
    id,
    input,
    logTrace
  }) {

    const knex = this;

    const query = knex(UNIT.NAME)
      .where({
        unit_id: id
      })
      .update(input)
      .returning("*");

    logQuery({
      logger: fastify.log,
      query,
      context: "Update Unit",
      logTrace
    });

    const response = await query;

    return response[0];
  }

  async function deleteById({
    id,
    logTrace
  }) {

    const knex = this;

    const query = knex(UNIT.NAME)
      .where({
        unit_id: id
      })

      .update({
        deleted_at:
          knex.fn.now(),

        updated_at:
          knex.fn.now()
      })

      .returning("*");

    logQuery({
      logger: fastify.log,
      query,
      context: "Delete Unit",
      logTrace
    });

    const response = await query;

    return response[0];
  }

  async function getUnitSummary({
    society_id,
    logTrace
  }) {

    const knex = this;

    const query = knex(UNIT.NAME)

      .where({
        is_active: true
      })

      .whereNull(
        "deleted_at"
      )

      .modify((qb) => {

        if (society_id) {

          qb.where({
            society_id
          });
        }
      })

      .select(
        knex.raw(
          "COUNT(*) AS total_units"
        ),

        knex.raw(
          "COUNT(CASE WHEN occupancy_status = 'VACANT' THEN 1 END) AS vacant"
        ),

        knex.raw(
          "COUNT(CASE WHEN occupancy_status = 'OWNER_OCCUPIED' THEN 1 END) AS owner_occupied"
        ),

        knex.raw(
          "COUNT(CASE WHEN occupancy_status = 'TENANT_OCCUPIED' THEN 1 END) AS rented"
        )
      )

      .first();

    logQuery({
      logger: fastify.log,
      query,
      context: "Get Unit Summary",
      logTrace
    });

    return await query;
  }

  async function createBlock({
    input,
    logTrace
  }) {

    const knex = this;

    const query = knex("blocks")
      .insert(input)
      .returning("*");

    logQuery({
      logger: fastify.log,
      query,
      context: "Create Block",
      logTrace
    });

    const response = await query;

    return response[0];
  }

  async function findBlocks({
    society_id,
    logTrace
  }) {

    const knex = this;

    const buildQuery = (withOccupancy) => {
      const q = knex("blocks as b")
        .leftJoin("units as u", function () {
          this.on("u.block_id", "=", "b.block_id")
            .andOn(knex.raw("u.deleted_at IS NULL"));
        })
        .whereNull("b.deleted_at")
        .modify((qb) => {
          if (society_id) qb.where("b.society_id", society_id);
        })
        .groupBy("b.block_id", "b.block_name", "b.total_floors", "b.description")
        .orderBy("b.block_name", "asc");

      if (withOccupancy) {
        q.select(
          "b.block_id",
          "b.block_name",
          "b.total_floors",
          "b.description",
          knex.raw("COUNT(DISTINCT u.unit_id) AS total_units"),
          knex.raw(`COUNT(DISTINCT u.unit_id) FILTER (WHERE u.occupancy_status != 'VACANT' AND u.deleted_at IS NULL) AS occupied_units`),
          knex.raw(`COUNT(DISTINCT u.unit_id) FILTER (WHERE u.occupancy_status = 'VACANT' AND u.deleted_at IS NULL) AS vacant_units`),
          knex.raw("COALESCE(SUM(u.occupant_count), 0) AS total_people_living"),
          knex.raw(`CASE WHEN COUNT(DISTINCT u.unit_id) > 0 THEN ROUND(COUNT(DISTINCT u.unit_id) FILTER (WHERE u.occupancy_status != 'VACANT')::numeric / COUNT(DISTINCT u.unit_id)::numeric * 100, 1) ELSE 0 END AS occupancy_percentage`)
        );
      } else {
        q.select(
          "b.block_id",
          "b.block_name",
          "b.total_floors",
          "b.description",
          knex.raw("COUNT(DISTINCT u.unit_id) AS total_units"),
          knex.raw("0 AS occupied_units"),
          knex.raw("COUNT(DISTINCT u.unit_id) AS vacant_units"),
          knex.raw("0 AS total_people_living"),
          knex.raw("0 AS occupancy_percentage")
        );
      }
      return q;
    };

    logQuery({ logger: fastify.log, query: buildQuery(true), context: "Find Blocks", logTrace });

    try {
      return await buildQuery(true);
    } catch (err) {
      fastify.log.warn({ err }, "findBlocks: occupancy columns missing, falling back to basic query");
      return await buildQuery(false);
    }
  }

  async function findBlockById({
    id,
    logTrace
  }) {

    const knex = this;

    const query = knex("blocks")

      .select("*")

      .where({
        block_id: id
      })

      .first();

    logQuery({
      logger: fastify.log,
      query,
      context: "Find Block By Id",
      logTrace
    });

    return await query;
  }

  return {
    createOne,
    findAllWithJoins,
    countWithFilters,
    findByIdWithResidents,
    updateById,
    deleteById,
    getUnitSummary,
    createBlock,
    findBlocks,
    findBlockById
  };
}

module.exports = unitsRepo;