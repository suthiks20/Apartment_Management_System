exports.up = async function (knex) {
  const hasCol = await knex.schema.hasColumn('users', 'must_reset_password');
  if (!hasCol) {
    await knex.schema.alterTable('users', table => {
      table.boolean('must_reset_password').notNullable().defaultTo(false);
    });
  }
};

exports.down = async function (knex) {
  const hasCol = await knex.schema.hasColumn('users', 'must_reset_password');
  if (hasCol) {
    await knex.schema.alterTable('users', table => {
      table.dropColumn('must_reset_password');
    });
  }
};
