const crypto = require('crypto');
const residentsRepo = require('../repository/residents');
const { CustomError } = require('../../../app/errorHandler');

function verifyResidentQRService(fastify) {
  const { findByIdWithJoins } = residentsRepo(fastify);

  return async ({ qr_payload, logTrace }) => {
    fastify.log.info({ message: 'verify resident QR service', logTrace });

    // Format: RES:{resident_id}:{32-char-hash}
    const parts = String(qr_payload ?? '').split(':');
    if (parts.length !== 3 || parts[0] !== 'RES') {
      throw CustomError.create({ httpCode: 400, message: 'Invalid resident QR format', code: 'INVALID_QR_FORMAT' });
    }

    const [, resident_id, provided_hash] = parts;
    const knex = await fastify.knex;

    const resident = await findByIdWithJoins.call(knex, { id: resident_id, logTrace });
    if (!resident) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    const expected_hash = crypto
      .createHash('sha256')
      .update(`resident:${resident_id}:${resident.society_id}`)
      .digest('hex')
      .slice(0, 32);

    if (provided_hash !== expected_hash) {
      throw CustomError.create({ httpCode: 403, message: 'Invalid QR token', code: 'INVALID_QR_TOKEN' });
    }

    let owner = null;
    if (resident.resident_type === 'TENANT' && resident.owner_resident_id) {
      const ownerRecord = await findByIdWithJoins.call(knex, { id: resident.owner_resident_id, logTrace });
      if (ownerRecord) {
        owner = {
          resident_id: ownerRecord.id,
          full_name: ownerRecord.full_name,
          mobile_primary: ownerRecord.mobile_primary ?? null,
        };
      }
    }

    return {
      resident_id: resident.id,
      full_name: resident.full_name,
      mobile_primary: resident.mobile_primary ?? null,
      resident_type: resident.resident_type,
      unit_number: resident.unit_number ?? 'No Unit',
      block_name: resident.block_name ?? 'No Block',
      society_name: resident.society_name ?? 'Unknown Society',
      move_in_date: resident.move_in_date ?? null,
      is_active: resident.is_active,
      owner,
    };
  };
}

module.exports = verifyResidentQRService;
