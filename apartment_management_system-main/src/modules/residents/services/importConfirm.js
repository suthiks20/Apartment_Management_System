function importConfirmService(fastify) {

  return async ({ rows, society_id }) => {

    const knex = await fastify.knex;

    console.log(
      "IMPORT ROWS => ",
      rows
    );

    const records = rows.map((r) => ({

      full_name:
        r.full_name,

      mobile_primary:
        r.mobile_primary,

      email:
        r.email || null,

      unit_id:
        r.unit_id,

      society_id:
        r.society_id ?? society_id,

      resident_type:
        r.resident_type,

      // FIXED HERE
      move_in_date:
        r.move_in_date ||
        new Date(),

      move_out_date:
        r.move_out_date || null,

      is_active:
        r.is_active !== false,

      created_at:
        knex.fn.now(),

      updated_at:
        knex.fn.now(),

    }));

    console.log(
      "INSERT RECORDS => ",
      records
    );

    await knex.transaction(async (trx) => {

      for (
        let i = 0;
        i < records.length;
        i += 100
      ) {

        await trx("residents")
          .insert(
            records.slice(i, i + 100)
          );

      }

    });

    return {

      inserted:
        records.length,

      message:
        `${records.length} residents imported successfully`,

    };

  };

}

module.exports =
  importConfirmService;