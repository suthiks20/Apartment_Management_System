const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { VISITOR_PASSES } = require("../commons/constants");

const ALLOWED_ROLES = ["ADMIN", "SUPER_ADMIN"];

function normalizeAllowedDays(value) {
  const validDayCodes = Object.values(VISITOR_PASSES.ALLOWED_DAYS);
  if (value === undefined || value === null) return undefined;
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
    if (!trimmed) return undefined;
    if (validDayCodes.includes(trimmed)) return [trimmed];
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeAllowedDays(parsed);
    } catch {
      throw CustomError.create({ httpCode: 422, message: "allowed_days must be a JSON array of valid day codes", code: "UNPROCESSABLE_ENTITY" });
    }
  }

  throw CustomError.create({ httpCode: 422, message: "allowed_days must be an array of valid day codes", code: "UNPROCESSABLE_ENTITY" });
}

function updatePassService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "UPDATE_PASS", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.society_id;

    const pass = await repo.findPassById.call(knex, { id, society_id, logTrace });
    if (!pass) throw CustomError.create({ httpCode: 404, message: "Pass not found", code: "NOT_FOUND" });
    if (!pass.is_active) throw CustomError.create({ httpCode: 409, message: "Pass is not active", code: "CONFLICT" });

    const canUpdate = ALLOWED_ROLES.includes(user.role) || pass.resident_id === user.user_id;
    if (!canUpdate) throw CustomError.create({ httpCode: 403, code: "REQUEST_FORBIDDEN" });

    const cleanString = (value) => (typeof value === "string" ? value.trim() : value);
    const valid_from = body.valid_from !== undefined ? String(body.valid_from).trim() : undefined;
    const valid_until = body.valid_until !== undefined ? String(body.valid_until).trim() : undefined;
    const pass_purpose = body.pass_purpose !== undefined ? cleanString(body.pass_purpose) : undefined;
    const allowed_time_from = body.allowed_time_from !== undefined ? cleanString(body.allowed_time_from) : undefined;
    const allowed_time_to = body.allowed_time_to !== undefined ? cleanString(body.allowed_time_to) : undefined;
    const allowed_days = body.allowed_days !== undefined ? normalizeAllowedDays(body.allowed_days) : undefined;

    const today = new Date().toISOString().slice(0, 10);
    if (valid_from !== undefined && valid_from < today) {
      throw CustomError.create({ httpCode: 422, message: "valid_from cannot be in the past", code: "UNPROCESSABLE_ENTITY" });
    }

    if (valid_from !== undefined && valid_until !== undefined) {
      if (valid_until <= valid_from) {
        throw CustomError.create({ httpCode: 422, message: "valid_until must be after valid_from", code: "UNPROCESSABLE_ENTITY" });
      }
    }

    if (valid_from !== undefined && valid_until === undefined) {
      if (valid_from >= pass.valid_until) {
        throw CustomError.create({ httpCode: 422, message: "valid_from must be before the current valid_until", code: "UNPROCESSABLE_ENTITY" });
      }
    }

    if (valid_until !== undefined && valid_from === undefined) {
      if (valid_until <= pass.valid_from) {
        throw CustomError.create({ httpCode: 422, message: "valid_until must be after the current valid_from", code: "UNPROCESSABLE_ENTITY" });
      }
    }

    if (allowed_time_from && allowed_time_to && allowed_time_to <= allowed_time_from) {
      throw CustomError.create({ httpCode: 422, message: "allowed_time_to must be after allowed_time_from", code: "UNPROCESSABLE_ENTITY" });
    }

    const input = {};
    if (valid_from !== undefined) input.valid_from = valid_from;
    if (valid_until !== undefined) input.valid_until = valid_until;
    if (pass_purpose !== undefined) input.pass_purpose = pass_purpose || null;
    if (allowed_time_from !== undefined) input.allowed_time_from = allowed_time_from || null;
    if (allowed_time_to !== undefined) input.allowed_time_to = allowed_time_to || null;
    if (allowed_days !== undefined) input.allowed_days = JSON.stringify(allowed_days);

    if (Object.keys(input).length === 0) {
      throw CustomError.create({ httpCode: 422, message: "No fields provided for update", code: "UNPROCESSABLE_ENTITY" });
    }

    input.updated_at = new Date().toISOString();

    const updated = await repo.updatePassById.call(knex, { id, society_id, input, logTrace });
    return { success: true, message: "Pass updated successfully", data: updated };
  };
}

module.exports = updatePassService;
