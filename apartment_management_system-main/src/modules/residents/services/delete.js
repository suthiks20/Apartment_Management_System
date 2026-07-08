const CustomError = require('../../../app/errorHandler/CustomError');
const residentsRepo = require('../repository/residents');

function deleteResidentsService(fastify) {
  const { findByIdWithJoins, softDeleteById, softDeleteVehiclesByResident, softDeletePetsByResident } = residentsRepo(fastify);

  return async ({ params, logTrace }) => {
    fastify.log.info({ message: 'delete residents service', logTrace });
    const { id } = params;
    const knex = await fastify.knex;

    const resident = await findByIdWithJoins.call(knex, { id, logTrace });
    if (!resident) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    const deleted = await softDeleteById.call(knex, { id, logTrace });

    await softDeleteVehiclesByResident.call(knex, { resident_id: id, logTrace });
    await softDeletePetsByResident.call(knex, { resident_id: id, logTrace });

    return deleted;
  };
}

module.exports = deleteResidentsService;
