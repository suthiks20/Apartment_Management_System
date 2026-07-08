const { mobileComplianceListHandler, mobileComplianceGetHandler } = require('./controller');
const { getMobileComplianceList, getMobileComplianceById } = require('./schema');

module.exports = async fastify => {
  fastify.route({ method: 'GET', url: '', schema: getMobileComplianceList, handler: mobileComplianceListHandler(fastify) });
  fastify.route({ method: 'GET', url: '/:id', schema: getMobileComplianceById, handler: mobileComplianceGetHandler(fastify) });
};
