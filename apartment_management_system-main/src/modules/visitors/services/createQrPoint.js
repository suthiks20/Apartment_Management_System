const { v4: uuidv4 } = require("uuid");
const patrolRepoFactory = require("../repository/patrol");
const { generateQrPayload, generatePointSecret } = require("../commons/patrolQr");

function createQrPointService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "CREATE_QR_POINT", user_id: user.user_id, logTrace });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { block_name, floor_number, label, latitude, longitude, allowed_radius_meters, society_id: bodySocietyId } = body;
    const society_id = bodySocietyId ?? user.society_id;
    const dto = { society_id, block_name, floor_number, label, latitude, longitude, allowed_radius_meters };
    console.log("DTO:", dto);
    const point = await knex.transaction(async trx => {
      const secret = generatePointSecret();
      const tempId = uuidv4();
      const payload = generateQrPayload({ pointId: tempId, societyId: society_id, blockName: block_name, floorNumber: floor_number, secret });
      const input = {
        id: tempId, society_id, block_name, floor_number, label, latitude, longitude,
        allowed_radius_meters: allowed_radius_meters ?? 30,
        qr_secret: secret, qr_payload: payload, is_active: true,
        created_by: user.user_id, updated_by: user.user_id,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString()
      };
      console.log("SERVICE DATA:", { input });
      const createdPoint = await repo.createQrPoint.call(trx, { input, logTrace, trx });
      console.log("INSERT DATA:", createdPoint);
      return createdPoint;
    });
    return { success: true, message: "QR point created", data: point };
  };
}
module.exports = createQrPointService;
