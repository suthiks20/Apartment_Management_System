exports.up = async knex => {
  const exists = await knex.schema.hasTable('lease_agreements');
  if (!exists) return;

  // Make lease_end nullable (open-ended leases allowed)
  await knex.raw(`
    ALTER TABLE lease_agreements
    ALTER COLUMN lease_end DROP NOT NULL
  `);

  // Add rent_amount alias column if only monthly_rent exists
  const hasRentAmount  = await knex.schema.hasColumn('lease_agreements', 'rent_amount');
  const hasMonthlyRent = await knex.schema.hasColumn('lease_agreements', 'monthly_rent');
  if (hasMonthlyRent && !hasRentAmount) {
    await knex.schema.alterTable('lease_agreements', t => {
      t.decimal('rent_amount', 12, 2).nullable();
    });
    await knex.raw('UPDATE lease_agreements SET rent_amount = monthly_rent WHERE rent_amount IS NULL');
  }

  // Add lease_url column if missing
  const hasLeaseUrl     = await knex.schema.hasColumn('lease_agreements', 'lease_url');
  const hasAgreementUrl = await knex.schema.hasColumn('lease_agreements', 'agreement_url');
  if (!hasLeaseUrl && !hasAgreementUrl) {
    await knex.schema.alterTable('lease_agreements', t => {
      t.string('lease_url', 500).nullable();
    });
  }
};

exports.down = () => {};
