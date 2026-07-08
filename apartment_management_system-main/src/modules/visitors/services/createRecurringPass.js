const crypto = require("crypto");
const visitorsRepoFactory = require("../repository/visitors");
const unitsRepoFactory = require("../../units/repository/units");
const residentsRepoFactory = require("../../residents/repository/residents");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITOR_PASSES } = require("../commons/constants");
const { signQrToken, verifyQrToken } = require("../commons/qrToken");

function createRecurringPassService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_RECURRING_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const unitsRepo = unitsRepoFactory(fastify);
    const residentsRepo = residentsRepoFactory(fastify);
    const knex = await fastify.knex;

    // TASK 3 & 4: Fetch unit and resident to extract society_id
    let unit = null;
    let resident = null;

    if (body.unit_id) {
      try {
        unit = await unitsRepo.findByIdWithResidents.call(knex, { id: body.unit_id, logTrace });
      } catch (error) {
        fastify.log.error({ err: error, logTrace }, "Error fetching unit");
        unit = null;
      }
    }

    if (body.resident_id) {
      try {
        resident = await residentsRepo.findByIdWithJoins.call(knex, { id: body.resident_id, logTrace });
      } catch (error) {
        fastify.log.error({ err: error, logTrace }, "Error fetching resident");
        resident = null;
      }
    }

    // TASK 5: Implement fallback logic
    const society_id = unit?.society_id || resident?.society_id || user.society_id;

    fastify.log.info({ resolved_society_id: society_id, unit, resident, logTrace }, "Society ID resolved for visitor pass");

    if (!society_id) {
      throw CustomError.create({ httpCode: 422, message: "society_id could not be determined from unit, resident, or authenticated user", code: "UNPROCESSABLE_ENTITY" });
    }

    const visitor_name = body.visitor_name?.trim();
    if (!visitor_name) throw CustomError.create({ httpCode: 422, message: "visitor_name cannot be empty", code: "UNPROCESSABLE_ENTITY" });

    const cleanString = (value) => typeof value === "string" ? value.trim() : null;
    const visitor_mobile = cleanString(body.visitor_mobile) || null;
    const pass_purpose = cleanString(body.pass_purpose) || null;
    const allowed_time_from = cleanString(body.allowed_time_from) || null;
    const allowed_time_to = cleanString(body.allowed_time_to) || null;

  const today = new Date().toISOString().slice(0, 10);
  if (body.valid_from < today) throw CustomError.create({ httpCode: 422, message: "valid_from cannot be in the past", code: "UNPROCESSABLE_ENTITY" });
  if (body.valid_until <= body.valid_from) throw CustomError.create({ httpCode: 422, message: "valid_until must be after valid_from", code: "UNPROCESSABLE_ENTITY" });

  if (allowed_time_from && allowed_time_to) {
    if (allowed_time_to <= allowed_time_from) {
      throw CustomError.create({ httpCode: 422, message: "allowed_time_to must be after allowed_time_from", code: "UNPROCESSABLE_ENTITY" });
    }
  }

  const validDayCodes = Object.values(VISITOR_PASSES.ALLOWED_DAYS);
  const normalizeAllowedDays = (value) => {
    if (value === undefined || value === null) return validDayCodes;
    if (Array.isArray(value)) {
      const normalized = value
        .filter((item) => item !== undefined && item !== null)
        .map((item) => String(item).trim())
        .filter(Boolean);

      const invalidDays = normalized.filter((d) => !validDayCodes.includes(d));
      if (invalidDays.length > 0) {
        throw CustomError.create({ httpCode: 422, message: `Invalid day codes: ${invalidDays.join(", ")}`, code: "UNPROCESSABLE_ENTITY" });
      }
      return normalized;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return validDayCodes;
      if (validDayCodes.includes(trimmed)) return [trimmed];
      try {
        const parsed = JSON.parse(trimmed);
        return normalizeAllowedDays(parsed);
      } catch {
        throw CustomError.create({ httpCode: 422, message: "allowed_days must be a JSON array of valid day codes", code: "UNPROCESSABLE_ENTITY" });
      }
    }

    throw CustomError.create({ httpCode: 422, message: "allowed_days must be an array of valid day codes", code: "UNPROCESSABLE_ENTITY" });
  };

  const allowed_days = body.allowed_days === undefined ? validDayCodes : normalizeAllowedDays(body.allowed_days);

  if (visitor_mobile) {
    const duplicate = await repo.findDuplicateActivePass.call(knex, {
      visitor_mobile,
      unit_id: body.unit_id,
      society_id,
      logTrace
    });
    if (duplicate) throw CustomError.create({ httpCode: 409, message: "An active pass already exists for this visitor at this unit", code: "CONFLICT" });
  }

  const pass = await knex.transaction(async trx => {
    const pass_id = crypto.randomUUID();
    const now = new Date().toISOString();

    const insertPayload = {
      id: pass_id,
      society_id,
      unit_id: body.unit_id,
      resident_id: body.resident_id,
      visitor_name,
      visitor_mobile: visitor_mobile ?? null,
      valid_from: body.valid_from,
      valid_until: body.valid_until,
      allowed_days: JSON.stringify(allowed_days ?? []),
      allowed_time_from: allowed_time_from ?? null,
      allowed_time_to: allowed_time_to ?? null,
      pass_purpose: pass_purpose ?? null,
      is_active: true,
      created_by: user.user_id,
      updated_by: user.user_id,
      created_at: now,
      updated_at: now
    };

    fastify.log.info({ module: "VISITORS", operation: "CREATE_RECURRING_PASS_PAYLOAD", payload: insertPayload, logTrace });

    await repo.createPass({
      input: insertPayload,
        trx,
        logTrace
      });

        const secret = process.env.QR_TOKEN_SECRET;
      if (!secret) {
        throw CustomError.create({ httpCode: 500, message: "QR token secret is not configured", code: "CONFIGURATION_ERROR" });
      }

      const validUntil = new Date(body.valid_until + "T23:59:59.999");
      const validUntilEpoch = Math.floor(validUntil.getTime() / 1000);
      const nowEpoch = Math.floor(Date.now() / 1000);
      const expiresIn = Math.max(validUntilEpoch - nowEpoch, 3600);
      const qrPayload = { pass_id, society_id, unit_id: body.unit_id };
      const qr_token = signQrToken(qrPayload, secret, expiresIn);
      const decoded = verifyQrToken(qr_token, secret);
      if (decoded.pass_id !== pass_id || decoded.society_id !== society_id) {
        throw CustomError.create({ httpCode: 500, message: "Generated QR token failed validation", code: "QR_TOKEN_SELF_CHECK_FAILED" });
      }

      return repo.updatePassById({
        id: pass_id,
        society_id,
        input: { qr_token, updated_at: new Date().toISOString() },
        trx,
        logTrace
      });
    });

    return { success: true, message: "Recurring pass created successfully", data: pass };
  };
}

module.exports = createRecurringPassService;
