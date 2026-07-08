const residentsRepo = require('../repository/residents');
const CustomError = require('../../../app/errorHandler/CustomError');

function addPetService(fastify) {
  const repo = residentsRepo(fastify);

  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ message: 'add pet service', logTrace });
    const knex = await fastify.knex;

    const resident = await repo.findByIdWithJoins.call(knex, { id: params.id, logTrace });
    if (!resident || !resident.is_active) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    // Bug fix (IDOR): a self-service resident could previously add a pet to ANY
    // other resident_id just by changing the URL param — force it to their own record.
    if (user?.resident_id && resident.id !== user.resident_id) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    const input = {
      resident_id:      params.id,
      unit_id:          resident.unit_id,
      society_id:       resident.society_id,
      pet_name:         body.pet_name,
      species:          body.species,
      breed:            body.breed            || null,
      vaccination_date: body.vaccination_date || null,
      vaccine_cert_url: body.vaccine_cert_url || null,
      // Extended fields (added via migration 20260611000037)
      nickname:         body.nickname         || null,
      color:            body.color            || null,
      gender:           body.gender           || null,
      age_years:        body.age_years        != null ? Number(body.age_years)   : null,
      weight_kg:        body.weight_kg        != null ? Number(body.weight_kg)   : null,
      is_vaccinated:    Boolean(body.is_vaccinated),
      medical_notes:    body.medical_notes    || null,
      is_aggressive:    Boolean(body.is_aggressive),
      notes:            body.notes            || null,
      photo_url:        body.photo_url        || null,
    };

    return repo.createPet.call(knex, { input, logTrace });
  };
}

module.exports = addPetService;
