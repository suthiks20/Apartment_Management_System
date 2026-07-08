const CustomError = require('../../../app/errorHandler/CustomError');

/**
 * GET /dashboard/staff-view
 *
 * Returns a personalised dashboard payload for the logged-in staff member.
 * Uses users.staff_id to locate the staff record and fetch attendance + role details.
 *
 * view_type values:
 *   STAFF_ADMIN   — staff member with role = 'ADMIN' (can assign tasks, see roster)
 *   STAFF_MEMBER  — regular working staff member
 */
function staffViewHandler(fastify) {
  return async (request, reply) => {
    const knex = await fastify.knex;
    const userId = request.user.user_id;

    // ── Resolve staff_id from the users table ────────────────────────────────
    const userRow = await knex('users')
      .select('staff_id', 'full_name', 'email')
      .where({ id: userId })
      .whereNull('deleted_at')
      .first();

    if (!userRow?.staff_id) {
      throw CustomError.create({
        httpCode: 404,
        message: 'No staff profile linked to this account',
        code: 'NOT_FOUND',
      });
    }

    // ── Fetch staff record ───────────────────────────────────────────────────
    const staff = await knex('staff')
      .where({ id: userRow.staff_id, is_active: true })
      .first();

    if (!staff) {
      throw CustomError.create({
        httpCode: 404,
        message: 'Staff record not found',
        code: 'NOT_FOUND',
      });
    }

    // ── Attendance: last 7 days ───────────────────────────────────────────────
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentAttendance = await knex('staff_attendance')
      .select('attendance_date', 'status', 'clock_in_at', 'clock_out_at', 'notes')
      .where({ staff_id: staff.id })
      .where('attendance_date', '>=', sevenDaysAgo.toISOString().slice(0, 10))
      .orderBy('attendance_date', 'desc')
      .limit(7);

    // ── Attendance totals this month ─────────────────────────────────────────
    const monthStart = new Date();
    monthStart.setDate(1);
    const monthlyStats = await knex('staff_attendance')
      .where({ staff_id: staff.id })
      .where('attendance_date', '>=', monthStart.toISOString().slice(0, 10))
      .select(
        knex.raw('COUNT(*) FILTER (WHERE status = \'PRESENT\') AS present_days'),
        knex.raw('COUNT(*) FILTER (WHERE status = \'ABSENT\')  AS absent_days'),
        knex.raw('COUNT(*) FILTER (WHERE status = \'LATE\')    AS late_days'),
        knex.raw('COUNT(*)                                     AS total_marked'),
      )
      .first();

    const isAdmin = staff.role === 'ADMIN';
    const viewType = isAdmin ? 'STAFF_ADMIN' : 'STAFF_MEMBER';

    // ── For Staff Admin: roster count for their department ───────────────────
    let rosterCount = null;
    if (isAdmin && staff.department) {
      const { count } = await knex('staff')
        .where({ society_id: staff.society_id, department: staff.department, is_active: true })
        .count('* as count')
        .first();
      rosterCount = Number(count);
    }

    return reply.code(200).send({
      success: true,
      data: {
        view_type: viewType,
        staff: {
          id:           staff.id,
          name:         staff.name,
          role:         staff.role,
          department:   staff.department,
          shift:        staff.shift,
          reporting_to: staff.reporting_to,
          mobile:       staff.mobile,
          is_active:    staff.is_active,
        },
        attendance: {
          recent:        recentAttendance,
          present_days:  Number(monthlyStats?.present_days ?? 0),
          absent_days:   Number(monthlyStats?.absent_days  ?? 0),
          late_days:     Number(monthlyStats?.late_days    ?? 0),
          total_marked:  Number(monthlyStats?.total_marked ?? 0),
        },
        roster_count: rosterCount,
      },
    });
  };
}

module.exports = staffViewHandler;
