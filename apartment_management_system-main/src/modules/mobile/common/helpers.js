/**
 * Runs a map of { key: asyncFn } concurrently and merges the results into a
 * single object. A failing entry never fails the whole aggregation - e.g. a
 * 403 from a service the current role isn't permitted to call (RBAC enforced
 * inside that service, not here) simply resolves to `null` for that key.
 */
async function aggregate(tasks, { logger, logTrace } = {}) {
  const keys = Object.keys(tasks);
  const settled = await Promise.allSettled(keys.map(key => tasks[key]()));

  const result = {};
  settled.forEach((outcome, index) => {
    const key = keys[index];
    if (outcome.status === 'fulfilled') {
      result[key] = outcome.value;
    } else {
      result[key] = null;
      if (logger) {
        logger.warn({
          message: `mobile aggregation: "${key}" failed, omitting from response`,
          err: outcome.reason,
          logTrace,
        });
      }
    }
  });

  return result;
}

/**
 * Shared society_id resolution used by every mobile controller: query override
 * (SUPER_ADMIN only, by convention) falling back to the caller's own society,
 * falling back to the first society row if the caller has none.
 */
async function resolveSocietyId(fastify, request) {
  let society_id = request.query.society_id ?? request.user.society_id;
  if (!society_id) {
    const knex = await fastify.knex;
    const first = await knex('societies').select('society_id').orderBy('society_id').first();
    society_id = first?.society_id ?? 1;
  }
  return Number(society_id);
}

module.exports = { aggregate, resolveSocietyId };
