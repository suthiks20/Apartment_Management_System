const patrolRepoFactory = require("../repository/patrol");
const { SECURITY_PATROLS } = require("../commons/constants");

function getPatrolHistoryService(fastify) {
  return async ({ query, user, logTrace }) => {
    const knex = await fastify.knex;
    const repo = patrolRepoFactory(fastify);
    const { guard_id, status, date_from, date_to, page = 1, page_size = 20 } = query;
    const normalizedStatus = status ? String(status).toUpperCase() : undefined;
    const supportedStatuses = Object.values(SECURITY_PATROLS.STATUS);
    const society_id = user.role === "SUPER_ADMIN" && query?.society_id ? Number(query.society_id) : user.society_id;
    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedPageSize = Math.min(Math.max(parseInt(page_size, 10) || 20, 1), 100);

    fastify.log.info({
      module: "PATROL",
      layer: "SERVICE",
      operation: "GET_HISTORY",
      user_id: user.user_id,
      society_id,
      filters: { guard_id, status: normalizedStatus, date_from, date_to, page: parsedPage, page_size: parsedPageSize },
      logTrace
    });

    if (normalizedStatus && !supportedStatuses.includes(normalizedStatus)) {
      const error = new Error(`Unsupported patrol status: ${normalizedStatus}`);
      error.statusCode = 400;
      throw error;
    }

    try {
      const result = await repo.findAllPatrols.call(knex, {
        society_id,
        guard_id,
        status: normalizedStatus,
        date_from,
        date_to,
        page: parsedPage,
        pageSize: parsedPageSize,
        logTrace
      });
      const pagination = result?.pagination || result?.meta?.pagination || {
        total: 0,
        page: parsedPage,
        page_size: parsedPageSize,
        total_pages: 0
      };

      fastify.log.info({
        module: "PATROL",
        layer: "SERVICE",
        operation: "GET_HISTORY_RESULT",
        user_id: user.user_id,
        society_id,
        logTrace,
        count: result?.data?.length ?? 0,
        pagination
      });

      return { success: true, data: result?.data || [], pagination };
    } catch (error) {
      fastify.log.error({
        module: "PATROL",
        layer: "SERVICE",
        operation: "GET_HISTORY_FAILED",
        user_id: user.user_id,
        society_id,
        filters: { guard_id, status: normalizedStatus, date_from, date_to, page: parsedPage, page_size: parsedPageSize },
        err: {
          message: error.message,
          stack: error.stack,
          code: error.code
        },
        logTrace
      });
      throw error;
    }
  };
}
module.exports = getPatrolHistoryService;
