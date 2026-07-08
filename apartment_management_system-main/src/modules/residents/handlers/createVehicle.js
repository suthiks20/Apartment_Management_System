const residentsRepo = require('../repository/residents');
const { CustomError } = require('../../../app/errorHandler');

function createVehicleHandler(fastify) {
  return async (request, reply) => {
    const { body, logTrace } = request;
    const knex = await fastify.knex;
    const repo = residentsRepo(fastify);

    const society_id = body.society_id ?? request.user.society_id;

    if (body.registration_no) {
      const duplicate = await repo.findVehicleByRegistration.call(knex, {
        registration_no: body.registration_no,
        society_id,
        logTrace
      });
      if (duplicate) {
        throw CustomError.create({ httpCode: 409, message: 'Vehicle with this registration number already exists in the society', code: 'CONFLICT' });
      }
    }

    const input = { ...body, society_id };
    const vehicle = await repo.createVehicle.call(knex, { input, logTrace });
    return reply.code(201).send(vehicle);
  };
}

module.exports = createVehicleHandler;
