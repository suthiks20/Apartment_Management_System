const residentsRepo = require('../repository/residents');
const { CustomError } = require('../../../app/errorHandler');
const crypto = require('crypto');

function getQRService(fastify) {
  const { findByIdWithJoins } = residentsRepo(fastify);

  return async ({ id, logTrace }) => {
    fastify.log.info({ message: 'get resident QR service', logTrace });
    const knex = await fastify.knex;

    const resident = await findByIdWithJoins.call(knex, { id, logTrace });
    if (!resident) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    const hash = crypto
      .createHash('sha256')
      .update(`resident:${id}:${resident.society_id}`)
      .digest('hex')
      .slice(0, 32);

    // RES: token used by the in-app guard scanner
    const qr_token = `RES:${id}:${hash}`;

    // Fetch owner details if this is a tenant
    let owner = null;
    if (resident.resident_type === 'TENANT' && resident.owner_resident_id) {
      const ownerRecord = await findByIdWithJoins.call(knex, { id: resident.owner_resident_id, logTrace });
      if (ownerRecord) {
        owner = { n: ownerRecord.full_name, c: ownerRecord.mobile_primary ?? null };
      }
    }

    // Self-contained payload — phone scans URL, all data is here, no backend needed
    const payload = {
      n: resident.full_name,
      u: resident.unit_number ?? 'No Unit',
      b: resident.block_name ?? 'No Block',
      s: resident.society_name ?? 'Unknown',
      c: resident.mobile_primary ?? null,
      t: resident.resident_type,
      h: hash,
      ...(owner ? { on: owner.n, oc: owner.c } : {}),
    };
    const qr_data = Buffer.from(JSON.stringify(payload)).toString('base64url');

    return {
      resident_id: resident.id,
      full_name: resident.full_name,
      mobile_primary: resident.mobile_primary ?? null,
      resident_type: resident.resident_type,
      unit_number: resident.unit_number ?? 'No Unit',
      block_name: resident.block_name ?? 'No Block',
      society_name: resident.society_name ?? 'Unknown Society',
      qr_token,
      qr_data,
      qr_url: `/api/v1/residents/${id}/qr`,
    };
  };
}

module.exports = getQRService;
