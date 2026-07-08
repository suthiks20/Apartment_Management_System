const CustomError = require('../../../app/errorHandler/CustomError');
const mobileResidentService = require('./service');
const { mobileSuccessResponse } = require('../common/response');
const { resolveSocietyId } = require('../common/helpers');

function handleError(error, request, reply, logMessage) {
  if (error instanceof CustomError) {
    return reply.code(error.code).send(error.response);
  }
  request.log.error({ err: error, logTrace: request.logTrace }, logMessage);
  return reply.code(500).send({ error: true, message: error.message || logMessage, code: 500 });
}

/**
 * Factory for the simple "resolve society_id, call one service method, wrap in the
 * mobile envelope" handler that every read-only resident screen follows. Keeps the
 * controller DRY - the actual data-fetching/reuse lives entirely in service.js.
 */
function makeResidentHandler(methodName, successMessage, logMessage) {
  return function residentHandler(fastify) {
    const service = mobileResidentService(fastify);

    return async (request, reply) => {
      try {
        const { logTrace } = request;
        const society_id = await resolveSocietyId(fastify, request);
        const data = await service[methodName]({
          user: request.user,
          society_id,
          query: request.query || {},
          logTrace,
        });
        return reply.code(200).send(mobileSuccessResponse(data, successMessage));
      } catch (error) {
        return handleError(error, request, reply, logMessage);
      }
    };
  };
}

function mobileResidentDashboardHandler(fastify) {
  const { getDashboard } = mobileResidentService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const society_id = await resolveSocietyId(fastify, request);
      const data = await getDashboard({ user: request.user, society_id, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Dashboard fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile resident dashboard handler');
    }
  };
}

function mobileResidentProfileGetHandler(fastify) {
  const { getProfile } = mobileResidentService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await getProfile({ user: request.user, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Profile fetched successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile resident profile get handler');
    }
  };
}

function mobileResidentProfileUpdateHandler(fastify) {
  const { updateProfile } = mobileResidentService(fastify);

  return async (request, reply) => {
    try {
      const { logTrace } = request;
      const data = await updateProfile({ user: request.user, body: request.body, logTrace });
      return reply.code(200).send(mobileSuccessResponse(data, 'Profile updated successfully'));
    } catch (error) {
      return handleError(error, request, reply, 'Error in mobile resident profile update handler');
    }
  };
}

const mobileResidentHomeHandler = makeResidentHandler('getDashboard', 'Home fetched successfully', 'Error in mobile resident home handler');
const mobileResidentBillsHandler = makeResidentHandler('getBills', 'Bills fetched successfully', 'Error in mobile resident bills handler');
const mobileResidentNotificationsHandler = makeResidentHandler('getNotifications', 'Notifications fetched successfully', 'Error in mobile resident notifications handler');
const mobileResidentComplaintsHandler = makeResidentHandler('getComplaints', 'Complaints fetched successfully', 'Error in mobile resident complaints handler');
const mobileResidentAmenitiesHandler = makeResidentHandler('getAmenities', 'Amenities fetched successfully', 'Error in mobile resident amenities handler');
const mobileResidentVisitorsHandler = makeResidentHandler('getVisitors', 'Visitors fetched successfully', 'Error in mobile resident visitors handler');
const mobileResidentVisitorFormHandler = makeResidentHandler('getVisitorForm', 'Visitor form fetched successfully', 'Error in mobile resident visitor-form handler');
const mobileResidentSosHandler = makeResidentHandler('getSos', 'SOS alerts fetched successfully', 'Error in mobile resident sos handler');
const mobileResidentSosHistoryHandler = makeResidentHandler('getSosHistory', 'SOS history fetched successfully', 'Error in mobile resident sos history handler');
const mobileResidentCommunityHandler = makeResidentHandler('getCommunity', 'Community feed fetched successfully', 'Error in mobile resident community handler');
const mobileResidentVotingHandler = makeResidentHandler('getVoting', 'Voting fetched successfully', 'Error in mobile resident voting handler');
const mobileResidentMessagesHandler = makeResidentHandler('getMessages', 'Messages fetched successfully', 'Error in mobile resident messages handler');

module.exports = {
  mobileResidentDashboardHandler,
  mobileResidentProfileGetHandler,
  mobileResidentProfileUpdateHandler,
  mobileResidentHomeHandler,
  mobileResidentBillsHandler,
  mobileResidentNotificationsHandler,
  mobileResidentComplaintsHandler,
  mobileResidentAmenitiesHandler,
  mobileResidentVisitorsHandler,
  mobileResidentVisitorFormHandler,
  mobileResidentSosHandler,
  mobileResidentSosHistoryHandler,
  mobileResidentCommunityHandler,
  mobileResidentVotingHandler,
  mobileResidentMessagesHandler,
};
