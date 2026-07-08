/**
 * Safety migration: add columns that may be missing depending on which prior
 * migrations actually ran successfully.
 */
exports.up = async knex => {
  const addIfMissing = async (table, col, define) => {
    const has = await knex.schema.hasColumn(table, col);
    if (!has) {
      await knex.schema.alterTable(table, t => define(t));
    }
  };

  // lease_agreements: rent_amount alias column
  if (await knex.schema.hasTable('lease_agreements')) {
    await addIfMissing('lease_agreements', 'rent_amount', t =>
      t.decimal('rent_amount', 12, 2).nullable()
    );
    // backfill rent_amount from monthly_rent for any rows where it is null
    await knex.raw(`
      UPDATE lease_agreements
      SET rent_amount = monthly_rent
      WHERE rent_amount IS NULL AND monthly_rent IS NOT NULL
    `);

    // make lease_end nullable (open-ended leases)
    await knex.raw(`
      ALTER TABLE lease_agreements ALTER COLUMN lease_end DROP NOT NULL
    `).catch(() => {});

    await addIfMissing('lease_agreements', 'lease_url', t =>
      t.string('lease_url', 500).nullable()
    );
  }

  // patrol_qr_points: route_name alias field may be missing in older schemas.
  if (await knex.schema.hasTable('patrol_qr_points')) {
    await addIfMissing('patrol_qr_points', 'route_name', t =>
      t.string('route_name', 150).nullable()
    );
  }

  // patrol_scan_logs: support fast first-scan lookup by patrol_id and scanned_at.
  if (await knex.schema.hasTable('patrol_scan_logs')) {
    await knex.raw(
      `CREATE INDEX IF NOT EXISTS patrol_scan_logs_patrol_id_scanned_at_index ON patrol_scan_logs (patrol_id, scanned_at)`
    );
  }

  // parking_slots: deleted_at and parking_status columns
  if (await knex.schema.hasTable('parking_slots')) {
    await addIfMissing('parking_slots', 'deleted_at', t =>
      t.timestamp('deleted_at').nullable()
    );
    await addIfMissing('parking_slots', 'parking_status', t =>
      t.string('parking_status', 30).notNullable().defaultTo('AVAILABLE')
    );
    await addIfMissing('parking_slots', 'updated_at', t =>
      t.timestamp('updated_at').notNullable().defaultTo(knex.fn.now())
    );
  }
};

exports.down = () => {};
