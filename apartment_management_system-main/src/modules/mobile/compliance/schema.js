const { reuseValidation } = require('../common/schemaHelpers');
const getAllCompliance = require('../../compliance/schemas/getAll');
const getComplianceById = require('../../compliance/schemas/getById');

const getMobileComplianceList = reuseValidation(getAllCompliance, {
  summary: 'Compliance Documents - list',
  description: 'Reuses compliance/services/getAll.js as-is.',
  dataType: 'array',
});

const getMobileComplianceById = reuseValidation(getComplianceById, {
  summary: 'Compliance Documents - detail',
  description: 'Reuses compliance/services/getById.js as-is.',
});

module.exports = { getMobileComplianceList, getMobileComplianceById };
