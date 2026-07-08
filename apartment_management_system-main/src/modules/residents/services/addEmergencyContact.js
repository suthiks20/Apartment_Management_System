const residentsRepo = require('../repository/residents');
const CustomError = require('../../../app/errorHandler/CustomError');

function addEmergencyContactService(fastify) {
  const repo = residentsRepo(fastify);

  return async ({ params, body, logTrace }) => {
    fastify.log.info({ message: 'add emergency contact service', logTrace });
    const knex = await fastify.knex;

    const resident = await repo.findById.call(knex, { id: params.id, logTrace });
    if (!resident || !resident.is_active) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    if (body.is_primary) {
      const existing = await repo.findPrimaryEmergencyContact.call(knex, { resident_id: params.id, logTrace });
      if (existing) {
        throw CustomError.create({ httpCode: 409, message: 'A primary emergency contact already exists for this resident', code: 'CONFLICT' });
      }
    }

    const input = {
      ...body,
      resident_id: params.id,
      society_id: resident.society_id
    };

    return repo.createEmergencyContact.call(knex, { input, logTrace });
  };
}

module.exports = addEmergencyContactService;
