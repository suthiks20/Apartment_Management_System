const residentsRepo = require('../repository/residents');
const CustomError = require('../../../app/errorHandler/CustomError');

function addVehicleService(fastify) {
  const repo = residentsRepo(fastify);

  return async ({ params, body, user, logTrace }) => {
    fastify.log.info({ message: 'add vehicle service', logTrace });
    const knex = await fastify.knex;

    // Bug fix: the route is POST /residents/:id/vehicles, but this previously read
    // body.resident_id instead of params.id — the URL resident and the resident
    // actually written to could silently differ. params.id is now the sole source
    // of truth for which resident this vehicle is attached to.
    const residentId = params.id;

    const resident = await repo.findByIdWithJoins.call(knex, {
      id: residentId,
      logTrace
    });
    if (!resident || !resident.is_active) {
      throw CustomError.create({ httpCode: 404, message: 'Resident not found', code: 'NOT_FOUND' });
    }

    // Bug fix (IDOR): a self-service resident could previously add a vehicle to ANY
    // other resident_id just by changing the URL/body — force it to their own record.
    if (user?.resident_id && resident.id !== user.resident_id) {
      throw CustomError.create({ httpCode: 403, message: 'Access denied', code: 'REQUEST_FORBIDDEN' });
    }

    // BR-RM-04: Check registration_no unique within society
    const duplicate = await repo.findVehicleByRegistration.call(knex, {
      registration_no: body.registration_no,
      society_id: resident.society_id,
      logTrace
    });
    if (duplicate) {
      throw CustomError.create({ httpCode: 409, message: 'Vehicle with this registration number already exists in the society', code: 'CONFLICT' });
    }

    // parking_slot stores a short slot_code (varchar 20), NOT a UUID
    const input = {
      resident_id:      residentId,
      unit_id:          resident.unit_id,
      society_id:       resident.society_id,
      vehicle_type:     body.vehicle_type,
      registration_no:  body.registration_no  || null,
      make:             body.make             || null,
      model:            body.model            || null,
      color:            body.color            || null,
      parking_slot:     body.parking_slot     || null,
      rc_url:           body.rc_url           || null,
      // Extended fields (added via migration 20260611000038)
      fuel_type:        body.fuel_type        || null,
      rfid_tag:         body.rfid_tag         || null,
      sticker_number:   body.sticker_number   || null,
      notes:            body.notes            || null,
      photo_url:        body.photo_url        || null,
    };

    const vehicle = await repo.createVehicle.call(knex, { input, logTrace });

    // If a parking slot code was provided, mark that slot as OCCUPIED
    if (input.parking_slot) {
      try {
        await knex('parking_slots')
          .where({ society_id: resident.society_id, slot_code: input.parking_slot, is_active: true })
          .update({ parking_status: 'OCCUPIED', updated_at: knex.fn.now() });
      } catch (err) {
        fastify.log.warn({ err }, 'addVehicle: could not update parking_status (non-fatal)');
      }
    }

    return vehicle;
  };
}

module.exports = addVehicleService;
