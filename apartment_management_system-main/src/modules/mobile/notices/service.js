const getAllNoticesService = require('../../notices/services/getAll');
const getNoticesByIdService = require('../../notices/services/getById');

/**
 * Mobile Community Notices - read-only thin wrappers over
 * notices/services/getAll.js and getById.js, unchanged.
 */
function mobileNoticesService(fastify) {
  const getAll = getAllNoticesService(fastify);
  const getById = getNoticesByIdService(fastify);

  return {
    listNotices: ({ society_id, query, logTrace }) => getAll({ filters: { ...query, society_id }, logTrace }),
    getNotice: ({ id, logTrace }) => getById({ id, logTrace }),
  };
}

module.exports = mobileNoticesService;
