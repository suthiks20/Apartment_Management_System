const visitorsRepoFactory = require("../repository/visitors");
const CustomError = require("../../../app/errorHandler/CustomError");
const { SOS_ALERTS } = require("../commons/constants");

function createSosAlertService(fastify) {
  return async ({ body, user, logTrace }) => {
    fastify.log.info({ module: "VISITORS", operation: "CREATE_SOS_ALERT", user_id: user.user_id, society_id: user.society_id, logTrace });

    const repo = visitorsRepoFactory(fastify);
    const knex = await fastify.knex;
    const society_id = user.society_id ?? body.society_id ?? null;
    if (!society_id) throw CustomError.create({ httpCode: 422, message: "society_id is required", code: "UNPROCESSABLE_ENTITY" });
    const now = new Date().toISOString();

    const alert = await knex.transaction(async trx => {
      return repo.createSosAlert({
        input: {
          society_id,
          unit_id: body.unit_id || null,
          resident_id: body.resident_id || null,
          [SOS_ALERTS.COLUMNS.REPORTED_BY]: body.reported_by?.trim() || null,
          alert_type: body.alert_type,
          description: body.description || null,
          latitude: body.latitude || null,
          longitude: body.longitude || null,
          status: SOS_ALERTS.STATUS.ACTIVE,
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

    const topic = process.env.GCP_PUBSUB_TOPIC_NOTIFICATIONS;
    if (topic) {
      try {
        await fastify.pubsub.publish(topic, {
          event: "SOS_ALERT",
          society_id,
          unit_id: body.unit_id,
          alert_type: body.alert_type,
          alert_id: alert.id,
          created_at: alert.created_at
        });
      } catch (err) {
        fastify.log.warn({ module: "VISITORS", operation: "SOS_PUBSUB", error: err, logTrace });
      }
    }

    return { success: true, message: "SOS alert created successfully", data: alert };
  };
}

module.exports = createSosAlertService;
