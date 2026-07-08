const patrolRepoFactory = require("../repository/patrol");
const { generateQrPayload, generatePointSecret } = require("../commons/patrolQr");
const CustomError = require("../../../app/errorHandler/CustomError");
function regenerateQrPointService(fastify) {
  return async ({ params, query, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "REGENERATE_QR", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { id } = params;
    const society_id = user.role === "SUPER_ADMIN" && query.society_id
      ? query.society_id
      : user.society_id;
    const point = await knex.transaction(async trx => {
      const existing = await repo.findQrPointById.call(trx, { id, society_id, logTrace });
      if (!existing) throw CustomError.create({ httpCode: 404, message: "QR point not found", code: "NOT_FOUND" });
      const secret = generatePointSecret();
      const payload = generateQrPayload({ pointId: id, societyId: society_id, blockName: existing.block_name, floorNumber: existing.floor_number, secret });
      return repo.updateQrPoint.call(trx, {
        id, society_id,
        input: { qr_secret: secret, qr_payload: payload, updated_at: new Date().toISOString(), updated_by: user.user_id },
        logTrace
      });
    });
    return { success: true, message: "QR regenerated", data: point };
  };
}
module.exports = regenerateQrPointService;
