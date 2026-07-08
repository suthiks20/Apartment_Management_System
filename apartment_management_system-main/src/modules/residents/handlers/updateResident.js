function updateResidentHandler(fastify) {
  return async (request, reply) => {
    try {
      const knex = await fastify.knex;
      const { id } = request.params;
      const {
        full_name, email, mobile_primary, mobile_secondary,
        resident_type, move_in_date, move_out_date, unit_id,
        member_count, is_active,
      } = request.body;

      const existing = await knex("residents").where("resident_id", id).first();
      if (!existing) {
        return reply.code(404).send({ message: "Resident not found" });
      }

      const updatePayload = { updated_at: knex.fn.now() };
      if (full_name        !== undefined) updatePayload.full_name        = full_name;
      if (email            !== undefined) updatePayload.email            = email;
      if (mobile_primary   !== undefined) updatePayload.mobile_primary   = mobile_primary;
      if (mobile_secondary !== undefined) updatePayload.mobile_secondary = mobile_secondary;
      if (resident_type    !== undefined) updatePayload.resident_type    = resident_type;
      if (move_in_date     !== undefined) updatePayload.move_in_date     = move_in_date;
      if (move_out_date    !== undefined) updatePayload.move_out_date    = move_out_date;
      if (unit_id          !== undefined) updatePayload.unit_id          = unit_id;
      if (member_count     !== undefined) updatePayload.member_count     = member_count;
      if (is_active        !== undefined) updatePayload.is_active        = is_active;

      const [updated] = await knex("residents")
        .where("resident_id", id)
        .update(updatePayload)
        .returning("*");

      return reply.code(200).send({ success: true, data: updated, message: "Resident updated successfully" });
    } catch (err) {
      fastify.log.error(err);
      return reply.code(500).send({ message: "Failed to update resident", error: err.message });
    }
  };
}

module.exports = updateResidentHandler;
