const CustomError = require('../../../app/errorHandler/CustomError');
const residentsRepo = require('../repository/residents');

function getResidentsByIdService(fastify) {
  const { findByIdWithJoins } = residentsRepo(fastify);

  return async ({ params, user, logTrace }) => {
    fastify.log.info({ message: 'get residents by id service', logTrace });
    const { id } = params;
    const knex = await fastify.knex;
    const record = await findByIdWithJoins.call(knex, { id, logTrace });
    if (!record) throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });

    // Bug fix: this endpoint had NO scoping — any authenticated resident/tenant/staff
    // could fetch any OTHER resident's full record (name, mobile, email, unit, lease)
    // by id, regardless of society or unit. Mirrors the fix already applied to
    // residents/services/getAll.js and export.js.
    if (user && user.role !== 'SUPER_ADMIN' && record.society_id !== user.society_id) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }
    if (user?.resident_id) {
      // findByIdWithJoins aliases resident_id as `id` (see repository/residents.js), not
      // `resident_id` — compare against `record.id` to match the actual selected column.
      const isSelf = record.id === user.resident_id;
      const isOwnersTenant = user.resident_type === 'OWNER' && record.owner_resident_id === user.resident_id;
      if (!isSelf && !isOwnersTenant) {
        throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
      }
    }

    return record;
  };
}

module.exports = getResidentsByIdService;
