const staffRepo = require("../repository/staff");

// TODO: Add validation / business logic before DB insert.

function createStaffService(fastify) {
  const { createOne } = staffRepo(fastify);

  return async ({ body, logTrace }) => {
    fastify.log.info({ message: "create staff service", logTrace });
    const knex = await fastify.knex;

    const existingStaff = await knex("staff")
      .where({ society_id: body.society_id, mobile: body.mobile })
      .first();

    if (existingStaff) {
      const error = new Error("A staff member with this mobile number already exists in the society.");
      error.statusCode = 409;
      throw error;
    }
    return createOne.call(knex, { input: body, logTrace });
  };
}

module.exports = createStaffService;
