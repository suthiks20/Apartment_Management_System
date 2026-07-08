function updateLeaseService(fastify) {

  return async ({ params, body }) => {

    const knex = await fastify.knex;

    // Build update only from fields explicitly present in the body
    const patch = {};
    if (body.resident_id    !== undefined) patch.tenant_resident_id = body.resident_id;
    if (body.lease_start    !== undefined) patch.lease_start         = body.lease_start;
    if (body.lease_end      !== undefined) patch.lease_end           = body.lease_end;
    if (body.rent_monthly   !== undefined) patch.monthly_rent        = body.rent_monthly;
    if (body.rent_amount    !== undefined) patch.rent_amount         = body.rent_amount;
    if (body.status         !== undefined) patch.status              = body.status;
    if (body.is_active      !== undefined) patch.is_active           = body.is_active;

    if (Object.keys(patch).length === 0) {
      return { success: true };
    }

    patch.updated_at = knex.fn.now();

    await knex('lease_agreements')
      .where('id', params.id)
      .update(patch);

    return { success: true };
  };
}

module.exports = updateLeaseService;
