const crypto = require("crypto");
const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITORS } = require("../commons/constants");
const { signQrToken, verifyQrToken } = require("../commons/qrToken");

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

function createVisitorService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_VISITOR", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && body.society_id ? body.society_id : user.society_id;

    const visitor_name = body.visitor_name?.trim();
    if (!visitor_name) throw CustomError.create({ httpCode: 422, message: "visitor_name cannot be empty", code: "UNPROCESSABLE_ENTITY" });

    const purpose = body.purpose?.trim() || null;
    const vehicle_number = body.vehicle_number?.trim() || null;

    const isPreApproved = body.visitor_type === VISITORS.TYPE.PRE_APPROVED || body.pre_approved === true;

    if (isPreApproved) {
      if (!body.unit_id) throw CustomError.create({ httpCode: 422, message: "unit_id is required for pre-approved visitors", code: "UNPROCESSABLE_ENTITY" });
      if (!body.resident_id) throw CustomError.create({ httpCode: 422, message: "resident_id is required for pre-approved visitors", code: "UNPROCESSABLE_ENTITY" });
    }

    const otp = isPreApproved
      ? String(Math.floor(100000 + Math.random() * 900000))
      : null;

    const otp_expires_at = isPreApproved
      ? new Date(Date.now() + Number(process.env.OTP_EXPIRY_SECONDS || 300) * 1000).toISOString()
      : null;

    const visitor = await knex.transaction(async trx => {
      const visitor_id = crypto.randomUUID();
      const now = new Date().toISOString();

      const newVisitor = await repo.createVisitor({
        input: {
          id: visitor_id,
          society_id,
          unit_id: body.unit_id || null,
          resident_id: body.resident_id || (isPreApproved ? null : NIL_UUID),
          visitor_name,
          visitor_mobile: body.visitor_mobile || null,
          visitor_type: body.visitor_type,
          purpose,
          pre_approved: isPreApproved,
          otp,
          otp_expires_at,
          vehicle_number,
          photo_url: body.photo_url || null,
          id_proof_type: body.id_proof_type || null,
          id_proof_number: body.id_proof_number || null,
          status: VISITORS.STATUS.PENDING,
          created_by: user.user_id,
          updated_by: user.user_id,
          created_at: now,
          updated_at: now
        },
        trx,
        logTrace
      });

      try {
        const expirySeconds = Number(process.env.QR_TOKEN_EXPIRY_HOURS || 24) * 3600;
        const secret = process.env.QR_TOKEN_SECRET;
        if (!secret) {
          throw CustomError.create({ httpCode: 500, message: "QR token secret is not configured", code: "CONFIGURATION_ERROR" });
        }

        const qrPayload = { visitor_id, society_id, unit_id: body.unit_id || null };
        const qr_token = signQrToken(qrPayload, secret, expirySeconds);
        const decoded = verifyQrToken(qr_token, secret);
        if (decoded.visitor_id !== visitor_id || decoded.society_id !== society_id) {
          throw CustomError.create({ httpCode: 500, message: "Generated QR token failed validation", code: "QR_TOKEN_SELF_CHECK_FAILED" });
        }
        const qr_expires_at = new Date(Date.now() + expirySeconds * 1000).toISOString();

        const updated = await repo.updateVisitorById({
          id: visitor_id,
          society_id,
          input: { qr_token, qr_expires_at, updated_at: new Date().toISOString() },
          trx,
          logTrace
        });

        const result = { ...newVisitor, ...updated };
        delete result.otp;
        return result;
      } catch (err) {
        fastify.log.error({ module: "VISITORS", operation: "CREATE_VISITOR_QR", error: err, logTrace });
        throw err;
      }
    });

    return { success: true, message: "Visitor created successfully", data: visitor };
  };
}

module.exports = createVisitorService;
