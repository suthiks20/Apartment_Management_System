exports.up = knex => {
  return knex.schema.hasTable('complaint_media').then(exists => {
    if (exists) return false;
    return knex.schema.createTable('complaint_media', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('complaint_id').notNullable();
      table.string('media_type', 10).notNullable();
      table.string('file_url', 500).notNullable();
      table.timestamp('uploaded_at').notNullable().defaultTo(knex.fn.now());
      table.uuid('uploaded_by').nullable();
      table.index('complaint_id');
    });
  });
};

exports.down = knex => knex.schema.dropTableIfExists('complaint_media');
