
exports.up = async knex => {
  const exists = await knex.schema.hasColumn('complaints', 'sla_hours');
  
  if (!exists) {
    await knex.schema.alterTable('complaints', table => {
      table.integer('sla_hours').nullable().defaultTo(null);
    });

    // Populate sla_hours from complaint_categories for existing complaints
    await knex('complaints').update({
      sla_hours: knex.raw(`
        (SELECT sla_hours FROM complaint_categories 
         WHERE complaint_categories.id = complaints.cat_id)
      `)
    });

    // Set default to 48 where it's still null (for cases where category doesn't exist)
    await knex('complaints')
      .whereNull('sla_hours')
      .update({ sla_hours: 48 });
  }
};

exports.down = knex => knex.schema.alterTable('complaints', table => {
  table.dropColumn('sla_hours');
});