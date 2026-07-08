const patrolRepoFactory = require("../repository/patrol");
const { verifyQrPayload, haversineMetres } = require("../commons/patrolQr");
const { SECURITY_PATROLS, PATROL_SCAN_LOGS, PATROL_FRAUD_FLAGS } = require("../commons/constants");
const CustomError = require("../../../app/errorHandler/CustomError");

const COOLDOWN_SECONDS = 60;
const RAPID_SCAN_WINDOW = 10;
const RAPID_SCAN_LIMIT = 5;

function submitScanService(fastify) {
  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ module: "PATROL", operation: "SUBMIT_SCAN", user_id: user.user_id, logTrace });
    console.log("SubmitScan service - params:", params, "body:", body, "user:", { user_id: user.user_id, society_id: user.society_id });
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { id: patrol_id } = params;
    const { qr_payload, latitude, longitude, accuracy, device_fingerprint } = body;
    const society_id = user.role === "SUPER_ADMIN"
      ? (body?.society_id ? Number(body.society_id) : null)
      : user.society_id;
    const guard_id = user.user_id;
    const now = new Date().toISOString();

    const result = await knex.transaction(async trx => {
      const patrol = await repo.findPatrolById.call(trx, { id: patrol_id, society_id, logTrace });
      if (!patrol) throw CustomError.create({ httpCode: 404, message: "Patrol not found", code: "NOT_FOUND" });
      if (patrol.guard_id !== guard_id) throw CustomError.create({ httpCode: 403, message: "Not your patrol", code: "FORBIDDEN" });
      if (patrol.patrol_status !== SECURITY_PATROLS.STATUS.ACTIVE) {
        throw CustomError.create({ httpCode: 409, message: "Patrol is not active", code: "CONFLICT" });
      }

      const windowStart = new Date(Date.now() - RAPID_SCAN_WINDOW * 1000).toISOString();
      const rapidCount = await repo.countRapidScans.call(trx, { guard_id, society_id, since: windowStart, logTrace, trx });
      if (rapidCount >= RAPID_SCAN_LIMIT) {
        await repo.createFraudFlag.call(trx, { input: { society_id, guard_id, flag_type: PATROL_FRAUD_FLAGS.FLAG_TYPE.RAPID_SCAN, details: `${rapidCount} scans in ${RAPID_SCAN_WINDOW}s`, flagged_at: now }, logTrace, trx });
        throw CustomError.create({ httpCode: 429, message: "Too many rapid scans detected", code: "TOO_MANY_REQUESTS" });
      }

      let pointId;
      try {
        const parts = qr_payload.split(".");
        const rawData = JSON.parse(Buffer.from(parts[0], "base64url").toString());
        pointId = rawData.pointId;

        if (society_id !== null && rawData.societyId !== society_id) {
          throw new Error("society mismatch");
        }
      } catch {
        throw CustomError.create({ httpCode: 422, message: "Malformed QR payload", code: "UNPROCESSABLE_ENTITY" });
      }

      const point = await repo.findQrPointById.call(trx, { id: pointId, society_id, logTrace });
      if (!point || !point.is_active) throw CustomError.create({ httpCode: 404, message: "QR point not found or inactive", code: "NOT_FOUND" });
      try {
        verifyQrPayload({ payload: qr_payload, secret: point.qr_secret, expectedPointId: pointId, expectedSocietyId: society_id });
      } catch {
        throw CustomError.create({ httpCode: 422, message: "QR signature invalid", code: "UNPROCESSABLE_ENTITY" });
      }

      const cooldownSince = new Date(Date.now() - COOLDOWN_SECONDS * 1000).toISOString();
      const recentScan = await repo.findRecentScanByGuardAndPoint.call(trx, { guard_id, qr_point_id: pointId, since: cooldownSince, logTrace });
      if (recentScan) {
        await repo.createScanLog.call(trx, { input: { patrol_id, qr_point_id: pointId, society_id, guard_id, scan_latitude: latitude, scan_longitude: longitude, device_fingerprint: `${device_fingerprint}${accuracy ? `|acc:${accuracy}` : ""}`, scan_status: PATROL_SCAN_LOGS.STATUS.REJECTED_COOLDOWN, rejection_reason: "Cooldown active", scanned_at: now, created_at: now }, logTrace, trx });
        throw CustomError.create({ httpCode: 429, message: `Cooldown active. Wait ${COOLDOWN_SECONDS}s.`, code: "TOO_MANY_REQUESTS" });
      }

      // GPS verification is INFORMATIONAL, not blocking. We compare the guard's
      // reported position against the checkpoint's expected location and flag —
      // but never reject — scans taken outside the allowed radius. This mirrors
      // real-world patrol software: the scan is always recorded and counts toward
      // completion, while supervisors still see the suspicious distance.
      let distMetres = null;
      let geoVerified = false;
      if (latitude != null && longitude != null && point.latitude != null && point.longitude != null) {
        distMetres = haversineMetres(parseFloat(point.latitude), parseFloat(point.longitude), parseFloat(latitude), parseFloat(longitude));
        geoVerified = distMetres <= point.allowed_radius_meters;
        if (!geoVerified) {
          await repo.createFraudFlag.call(trx, { input: { society_id, guard_id, qr_point_id: pointId, flag_type: PATROL_FRAUD_FLAGS.FLAG_TYPE.OUTSIDE_RADIUS, details: `Distance ${Math.round(distMetres)}m, allowed ${point.allowed_radius_meters}m`, flagged_at: now }, logTrace, trx });
        }
      }

      const scanLog = await repo.createScanLog.call(trx, { input: { patrol_id, qr_point_id: pointId, society_id, guard_id, scan_latitude: latitude, scan_longitude: longitude, distance_meters: distMetres, geo_verified: geoVerified, device_fingerprint: `${device_fingerprint}${accuracy ? `|acc:${accuracy}` : ""}`, scan_status: PATROL_SCAN_LOGS.STATUS.SUCCESS, scanned_at: now, created_at: now }, logTrace, trx });
      const scannedCount = await repo.countSuccessfulScansForPatrol.call(trx, { patrol_id, logTrace, trx });
      const completionPct = patrol.total_points > 0
        ? Math.min(100, Math.round((scannedCount / patrol.total_points) * 10000) / 100) : 0;
      await repo.updatePatrol.call(trx, { id: patrol_id, society_id, input: { scanned_points: scannedCount, completion_pct: completionPct, updated_at: now }, logTrace, trx });

      return { scanLog, point_label: point.label, block_name: point.block_name, floor_number: point.floor_number, distance_meters: distMetres, geo_verified: geoVerified, scanned_points: scannedCount, completion_pct: completionPct, scanned_at: now };
    });

    return { success: true, message: `"${result.point_label}" scanned successfully`, data: result };
  };
}
module.exports = submitScanService;
