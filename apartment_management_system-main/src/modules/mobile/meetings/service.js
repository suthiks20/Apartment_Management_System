const getAllMeetingsService = require('../../meetings/services/getAll');
const getMeetingsByIdService = require('../../meetings/services/getById');

/**
 * Mobile Meeting Details - read-only thin wrappers over
 * meetings/services/getAll.js and getById.js, unchanged.
 */
function mobileMeetingsService(fastify) {
  const getAll = getAllMeetingsService(fastify);
  const getById = getMeetingsByIdService(fastify);

  return {
    listMeetings: ({ society_id, query, logTrace }) => getAll({ filters: { ...query, society_id }, logTrace }),
    getMeeting: ({ id, logTrace }) => getById({ id, logTrace }),
  };
}

module.exports = mobileMeetingsService;
