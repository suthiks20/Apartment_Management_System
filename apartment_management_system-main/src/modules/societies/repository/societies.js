const { logQuery } = require('../../../app/commons/helpers');
const { SOCIETIES } = require('../commons/constants');

function societiesRepo(fastify) {
  async function findAll({ logTrace }) {
    const knex = this;
    const query = knex('societies as s')
      .leftJoin('blocks as b', function () {
        this.on('b.society_id', 's.society_id')
            .andOnVal('b.is_active', true)
            .andOnNull('b.deleted_at');
      })
      .leftJoin('units as u', function () {
        this.on('u.society_id', 's.society_id')
            .andOnNull('u.deleted_at');
      })
      .leftJoin('residents as r', function () {
        this.on('r.unit_id', 'u.unit_id')
            .andOnVal('r.is_active', true)
            .andOnNull('r.deleted_at');
      })
      .select(
        's.society_id',
        's.society_name',
        's.city',
        's.state',
        's.pincode',
        's.is_active',
        's.address_line1',
        's.logo_url',
        's.gst_number',
        's.established_date',
        knex.raw('COUNT(DISTINCT b.block_id) AS total_blocks'),
        knex.raw('COUNT(DISTINCT u.unit_id) AS total_units'),
        knex.raw('COUNT(DISTINCT CASE WHEN r.resident_id IS NOT NULL THEN u.unit_id END) AS occupied_units'),
        knex.raw(`
          ROUND(
            (COUNT(DISTINCT CASE WHEN r.resident_id IS NOT NULL THEN u.unit_id END)::decimal
            / NULLIF(COUNT(DISTINCT u.unit_id), 0)) * 100, 0
          ) AS occupancy_percentage
        `)
      )
      .where({ 's.is_active': true })
      .groupBy('s.society_id')
      .orderBy('s.society_id');
    logQuery({ logger: fastify.log, query, context: 'Find All Societies', logTrace });
    return query;
  }

  async function findById({ id, logTrace }) {
    const knex = this;
    const query = knex(SOCIETIES.NAME).where({ society_id: id }).first();
    logQuery({ logger: fastify.log, query, context: 'Find Society By Id', logTrace });
    return query;
  }

  async function updateById({ id, input, logTrace }) {
    const knex = this;
    const query = knex(SOCIETIES.NAME).where({ society_id: id }).returning('*').update(input);
    logQuery({ logger: fastify.log, query, context: 'Update Society', logTrace });
    const res = await query;
    return res[0];
  }

  return { findAll, findById, updateById };
}

module.exports = societiesRepo;
