const getAllComplianceService = require('../../compliance/services/getAll');
const getComplianceByIdService = require('../../compliance/services/getById');

/**
 * Mobile Compliance Documents - read-only thin wrappers over
 * compliance/services/getAll.js and getById.js, unchanged.
 */
function mobileComplianceService(fastify) {
  const getAll = getAllComplianceService(fastify);
  const getById = getComplianceByIdService(fastify);

  return {
    listCompliance: ({ society_id, query, logTrace }) => getAll({ filters: { ...query, society_id }, logTrace }),
    getComplianceDoc: ({ id, logTrace }) => getById({ id, logTrace }),
  };
}

module.exports = mobileComplianceService;
