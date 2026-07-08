exports.up = knex =>
  knex.raw('ALTER TABLE roles ALTER COLUMN code DROP NOT NULL');

exports.down = knex =>
  knex.raw('ALTER TABLE roles ALTER COLUMN code SET NOT NULL');
