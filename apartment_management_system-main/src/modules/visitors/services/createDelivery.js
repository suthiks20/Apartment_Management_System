const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { DELIVERY_ENTRIES } = require("../commons/constants");

const ALLOWED_ROLES = ["SECURITY", "ADMIN", "SUPER_ADMIN"];

function createDeliveryService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_DELIVERY", user_id: user.user_id, society_id: user.society_id, logTrace });

    if (!ALLOWED_ROLES.includes(user.role)) {
      throw CustomError.create({ httpCode: 403, code: "REQUEST_FORBIDDEN" });
    }

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;

    const society_id = user.role === "SUPER_ADMIN" && body.society_id ? body.society_id : user.society_id || body.society_id || null;
    if (!society_id) throw CustomError.create({ httpCode: 422, message: "society_id is required", code: "UNPROCESSABLE_ENTITY" });
    if (!body.resident_id) throw CustomError.create({ httpCode: 422, message: "resident_id is required", code: "UNPROCESSABLE_ENTITY" });

    const delivery_from = body.delivery_from?.trim() || null;
    const delivered_by_name = body.delivered_by_name?.trim() || null;
    const vehicle_number = body.vehicle_number?.trim() || null;

    if (body.photo_url) {
      if (!/^https:\/\//i.test(body.photo_url) || /^(javascript:|data:)/i.test(body.photo_url)) {
        throw CustomError.create({ httpCode: 422, message: "photo_url must be a valid HTTPS URL", code: "UNPROCESSABLE_ENTITY" });
      }
    }

    const now = new Date().toISOString();
    const delivery = await knex.transaction(async trx => {
      return repo.createDelivery({
        input: {
          society_id,
          unit_id: body.unit_id,
          resident_id: body.resident_id || null,
          delivery_type: body.delivery_type,
          delivery_from,
          tracking_number: body.tracking_number || null,
          delivered_by_name,
          delivered_by_mobile: body.delivered_by_mobile || null,
          vehicle_number,
          photo_url: body.photo_url || null,
          received_at: now,
          guard_id: user.user_id,
          status: DELIVERY_ENTRIES.STATUS.RECEIVED,
          delivery_notes: body.delivery_notes || null,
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

    return { success: true, message: "Delivery entry created successfully", data: delivery };
  };
}

module.exports = createDeliveryService;
