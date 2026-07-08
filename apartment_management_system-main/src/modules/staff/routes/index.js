const schemas = require("../schemas");
const handlers = require("../handlers");

module.exports = async fastify => {
  fastify.route({
    method: "POST",
    url: "/staff",
    schema: schemas.postCreateStaff,
    handler: handlers.create(fastify)
  });

  fastify.route({
    method: "POST",
    url: "/staff/with-user",
    schema: {
      tags: ['STAFF'],
      summary: 'Atomically create a staff record and their auth user account',
      body: {
        type: 'object',
        required: ['full_name', 'email', 'mobile', 'password', 'role_id'],
        properties: {
          full_name:    { type: 'string' },
          email:        { type: 'string' },
          mobile:       { type: 'string' },
          password:     { type: 'string' },
          society_id:   { type: 'integer' },
          role_id:      { type: 'string' },
          designation:  { type: 'string' },
          department:   { type: 'string' },
          shift:        { type: 'string' },
          reporting_to: { type: 'string' },
          is_staff_admin: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    },
    handler: handlers.createStaffWithUser(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/staff",
    schema: schemas.getAllStaff,
    handler: handlers.getAll(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/staff/attendance",
    schema: schemas.getAllAttendance,
    handler: handlers.getAttendance(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/staff/attendance/summary",
    schema: schemas.getAttendanceSummary,
    handler: handlers.getAttendanceSummary(fastify)
  });

  fastify.route({
    method: "POST",
    url: "/staff/attendance",
    schema: schemas.createAttendance,
    handler: handlers.createAttendance(fastify)
  });

  fastify.route({
    method: "GET",
    url: "/staff/:id",
    schema: schemas.getStaffById,
    handler: handlers.getById(fastify)
  });

  fastify.route({
    method: "PUT",
    url: "/staff/:id",
    schema: schemas.putUpdateStaff,
    handler: handlers.update(fastify)
  });

  fastify.route({
    method: "DELETE",
    url: "/staff/:id",
    schema: schemas.deleteStaff,
    handler: handlers.del(fastify)
  });
};
