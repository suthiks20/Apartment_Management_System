exports.up = knex =>
  knex.schema.hasTable('users').then(exists => {
    if (exists) return;
    return knex.schema.createTable('users', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').nullable().references('society_id').inTable('societies');
      table.string('full_name', 150).notNullable();
      table.string('email', 150).notNullable().unique();
      table.string('mobile', 15).notNullable();
      table.string('password_hash', 255).notNullable();
      table.string('role', 30).notNullable();
      table.boolean('is_active').notNullable().defaultTo(true);
      table.boolean('mfa_enabled').notNullable().defaultTo(false);
      table.string('mfa_secret', 100).nullable();
      table.timestamp('last_login_at').nullable();
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('email');
      table.index('society_id');
      table.index('role');
      table.index('is_active');
    });
  })
  .then(() => knex.schema.hasTable('sessions').then(exists => {
    if (exists) return;
    return knex.schema.createTable('sessions', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users');
      table.string('refresh_token', 512).notNullable().unique();
      table.timestamp('expires_at').notNullable();
      table.boolean('is_revoked').notNullable().defaultTo(false);
      table.specificType('ip_address', 'INET').nullable();
      table.text('user_agent').nullable();
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.index('user_id');
      table.index('refresh_token');
      table.index('is_revoked');
    });
  }))
  .then(() => knex.schema.hasTable('audit_logs').then(exists => {
    if (exists) return;
    return knex.schema.createTable('audit_logs', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').nullable().references('id').inTable('users');
      table.integer('society_id').nullable();
      table.string('action', 100).notNullable();
      table.string('entity_type', 100).notNullable();
      table.string('entity_id', 100).nullable();
      table.jsonb('old_value').nullable();
      table.jsonb('new_value').nullable();
      table.specificType('ip_address', 'INET').nullable();
      table.text('user_agent').nullable();
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.index('user_id');
      table.index('society_id');
      table.index('entity_type');
      table.index('created_at');
    });
  }));

exports.down = knex =>
  knex.schema
    .dropTableIfExists('audit_logs')
    .then(() => knex.schema.dropTableIfExists('sessions'))
    .then(() => knex.schema.dropTableIfExists('users'));
