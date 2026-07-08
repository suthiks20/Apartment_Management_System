const { logQuery } = require("../../../app/commons/helpers");
const { STAFF } = require("../commons/constants");

function staffAttendanceRepo(fastify) {
  async function createOne({ input, logTrace, trx }) {
    const knex = trx ?? this;
    const query = knex(STAFF.ATTENDANCE.NAME).returning("*").insert(input);
    logQuery({ logger: fastify.log, query, context: "Create Staff Attendance", logTrace });
    const response = await query;
    return response[0];
  }

  async function findAll({ filters = {}, logTrace }) {
    const knex = this;
    const query = knex(`${STAFF.ATTENDANCE.NAME} as sa`)
      .select(
        "sa.id",
        "sa.staff_id",
        "sa.society_id",
        "sa.attendance_date",
        "sa.status",
        "sa.clock_in_at",
        "sa.clock_out_at",
        "sa.latitude",
        "sa.longitude",
        "sa.accuracy",
        "sa.notes",
        "sa.created_at",
        "sa.updated_at",
        "s.name",
        "s.role",
        "s.mobile"
      )
      .leftJoin(`${STAFF.NAME} as s`, "sa.staff_id", "s.id")
      .where("sa.society_id", filters.society_id)
      .orderBy("sa.attendance_date", "desc")
      .orderBy("sa.created_at", "desc");

    if (filters.status) {
      query.where("sa.status", filters.status);
    }

    if (filters.search) {
      query.where((builder) => {
        builder
          .orWhereILike("s.name", `%${filters.search}%`)
          .orWhereILike("s.role", `%${filters.search}%`)
          .orWhereILike("s.mobile", `%${filters.search}%`);
      });
    }

    if (filters.date_from) {
      query.where("sa.attendance_date", ">=", filters.date_from);
    }

    if (filters.date_to) {
      query.where("sa.attendance_date", "<=", filters.date_to);
    }

    const page = Number(filters.page) || 1;
    const pageSize = Number(filters.page_size) || 25;
    const offset = (page - 1) * pageSize;

    const countQuery = query.clone().clearSelect().clearOrder().count({ total: "sa.id" });
    query.limit(pageSize).offset(offset);

    logQuery({ logger: fastify.log, query, context: "Find Staff Attendance", logTrace });
    const [rows, countResult] = await Promise.all([query, countQuery]);

    return {
      data: rows,
      total: Number((countResult?.[0]?.total ?? 0)),
      page,
      page_size: pageSize,
    };
  }

  async function findSummary({ filters = {}, logTrace }) {
    const knex = this;
    const baseQuery = knex(STAFF.ATTENDANCE.NAME).where("society_id", filters.society_id);

    if (filters.date_from) {
      baseQuery.where("attendance_date", ">=", filters.date_from);
    }

    if (filters.date_to) {
      baseQuery.where("attendance_date", "<=", filters.date_to);
    }

    const statusRows = await baseQuery
      .clone()
      .select("status")
      .count({ total: "id" })
      .groupBy("status");

    const activeStaffCount = await knex(STAFF.NAME)
      .count({ total: "id" })
      .where({ society_id: filters.society_id, is_active: true })
      .first();

    const summary = {
      total_staff: Number(activeStaffCount?.total ?? 0),
      present: 0,
      late: 0,
      absent: 0,
      records: Number(statusRows.reduce((sum, item) => sum + Number(item.total ?? 0), 0)),
    };

    statusRows.forEach((row) => {
      const status = String(row.status ?? "").toUpperCase();
      if (status === "PRESENT") summary.present = Number(row.total ?? 0);
      if (status === "LATE") summary.late = Number(row.total ?? 0);
      if (status === "ABSENT") summary.absent = Number(row.total ?? 0);
    });

    return summary;
  }

  return { createOne, findAll, findSummary };
}

module.exports = staffAttendanceRepo;
