const importConfirmService = require('../services/importConfirm');

function importConfirmHandler(fastify) {
  const confirm = importConfirmService(fastify);

  return async (request, reply) => {
    try {
      const { body, logTrace } = request;

      console.log("IMPORT CONFIRM BODY => ", body);

      const society_id = request.user.society_id ?? 1;

      const rows =
        body.rows ||
        body.valid ||
        body.valid_rows ||
        body.data ||
        [];

      if (!Array.isArray(rows) || rows.length === 0) {
        return reply.code(400).send({
          message: 'No valid rows received for import',
        });
      }

      const result = await confirm({
        rows,
        society_id,
        logTrace,
      });

      return reply.code(200).send(result);

    } catch (err) {

      console.error("IMPORT CONFIRM ERROR => ", err);

      return reply.code(500).send({
        message: err.message || 'Import failed',
      });
    }
  };
}

module.exports = importConfirmHandler;