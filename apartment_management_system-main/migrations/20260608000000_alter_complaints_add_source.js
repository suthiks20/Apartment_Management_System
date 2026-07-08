'use strict';

exports.up = async function(knex) {
  const hasColumn = await knex.schema.hasColumn('complaints', 'complaint_source');
  if (!hasColumn) {
    await knex.schema.table('complaints', table => {
      table.string('complaint_source', 20).defaultTo('USER').notNullable()
        .comment('USER = raised by resident, MANAGEMENT = raised by admin/management');
    });
  }
};

exports.down = async function(knex) {
  const hasColumn = await knex.schema.hasColumn('complaints', 'complaint_source');
  if (hasColumn) {
    await knex.schema.table('complaints', table => {
      table.dropColumn('complaint_source');
    });
  }
};