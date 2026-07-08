const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { DELIVERY_ENTRIES } = require("../commons/constants");

function markDeliveredService(fastify) {
  return async ({ params, body, query, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "MARK_DELIVERED", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;

    const delivery = await knex.transaction(async trx => {
      const existing = await repo.findDeliveryById.call(knex, { id, society_id, logTrace });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "Delivery not found", code: "NOT_FOUND" });

      if (existing.status === DELIVERY_ENTRIES.STATUS.DELIVERED) {
        throw CustomError.create({ httpCode: 409, message: "Delivery already marked as delivered", code: "CONFLICT" });
      }
      if (existing.status === DELIVERY_ENTRIES.STATUS.RETURNED || existing.status === DELIVERY_ENTRIES.STATUS.LOST) {
        throw CustomError.create({ httpCode: 422, message: "Cannot mark a returned or lost delivery as delivered", code: "UNPROCESSABLE_ENTITY" });
      }
      if (existing.status !== DELIVERY_ENTRIES.STATUS.RECEIVED) {
        throw CustomError.create({ httpCode: 422, message: `Invalid delivery status transition from ${existing.status} to DELIVERED`, code: "UNPROCESSABLE_ENTITY" });
      }

      const now = new Date().toISOString();
      return repo.markDelivered({
        id,
        society_id,
        input: {
          [DELIVERY_ENTRIES.COLUMNS.STATUS]: DELIVERY_ENTRIES.STATUS.DELIVERED,
          [DELIVERY_ENTRIES.COLUMNS.DELIVERED_TO_RESIDENT_AT]: now,
          [DELIVERY_ENTRIES.COLUMNS.UPDATED_BY]: user.user_id,
          [DELIVERY_ENTRIES.COLUMNS.UPDATED_AT]: now
        },
        trx,
        logTrace
      });
    });

    return { success: true, message: "Delivery marked as delivered", data: delivery };
  };
}

module.exports = markDeliveredService;
