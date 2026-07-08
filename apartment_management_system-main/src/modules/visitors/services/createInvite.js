const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITOR_INVITES } = require("../commons/constants");

function createInviteService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_INVITE", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && body.society_id
      ? body.society_id
      : user.society_id;
    const today = new Date().toISOString().slice(0, 10);

    if (body.expected_date < today) {
      throw CustomError.create({ httpCode: 422, message: "Expected date must be today or a future date", code: "UNPROCESSABLE_ENTITY" });
    }

    const visitor_name = body.visitor_name?.trim();
    if (!visitor_name) throw CustomError.create({ httpCode: 422, message: "visitor_name cannot be empty", code: "UNPROCESSABLE_ENTITY" });

    const purpose = body.purpose?.trim() || null;
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    const valid_from = new Date(`${body.expected_date}T${body.expected_time || "00:00:00"}Z`).toISOString();
    const valid_until = new Date(`${body.expected_date}T23:59:59Z`).toISOString();

    const now = new Date().toISOString();

    const invite = await knex.transaction(async trx => {
      return repo.createInvite({
        input: {
          society_id,
          unit_id: body.unit_id,
          resident_id: body.resident_id,
          visitor_name,
          visitor_mobile: body.visitor_mobile,
          expected_date: body.expected_date,
          expected_time: body.expected_time || null,
          purpose,
          otp,
          qr_code_url: null,
          status: VISITOR_INVITES.STATUS.PENDING,
          valid_from,
          valid_until,
          is_active: true,
          created_by: user.user_id,
          updated_by: user.user_id,
          created_at: now,
          updated_at: now
        },
        trx,
        logTrace
      });
    });

    const safeInvite = { ...invite };
    delete safeInvite.otp;

    return { success: true, message: "Visitor invite created successfully", data: safeInvite };
  };
}

module.exports = createInviteService;
