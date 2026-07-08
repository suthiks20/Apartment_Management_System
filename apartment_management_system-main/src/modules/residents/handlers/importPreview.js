const importPreviewService = require('../services/importPreview');

function importPreviewHandler(fastify) {
  const preview = importPreviewService(fastify);

  return async (request, reply) => {
    try {
      const { body, logTrace } = request;
      const society_id = Number(body.society_id ?? request.user?.society_id ?? 1) || 1;
      const result = await preview({ rows: body.rows, society_id, logTrace });
      return reply.code(200).send(result);
    } catch (err) {
      request.log.error({ err }, 'Error in importPreview handler');
      return reply.code(500).send({ success: false, errors: [{ message: err.message || 'Preview failed' }] });
    }
  };
}

module.exports = importPreviewHandler;
