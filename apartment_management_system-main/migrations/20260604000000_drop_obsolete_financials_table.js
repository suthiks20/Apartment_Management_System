exports.up = knex => knex.schema.dropTableIfExists('financials');
exports.down = () => Promise.resolve();