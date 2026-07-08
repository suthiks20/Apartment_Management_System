const submitRatingService = require('../services/submitRating');

function submitRatingHandler(fastify) {
  const submitRating = submitRatingService(fastify);
  return async (request, reply) => {
    const { params, body, logTrace } = request;
    const response = await submitRating({ params, body, logTrace });
    return reply.code(200).send(response);
  };
}

module.exports = submitRatingHandler;
