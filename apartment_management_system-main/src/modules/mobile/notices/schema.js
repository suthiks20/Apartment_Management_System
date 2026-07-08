const { reuseValidation } = require('../common/schemaHelpers');
const getAllNotices = require('../../notices/schemas/getAll');
const getNoticesById = require('../../notices/schemas/getById');

const getMobileNoticesList = reuseValidation(getAllNotices, {
  summary: 'Community Notices - list',
  description: 'Reuses notices/services/getAll.js as-is.',
  dataType: 'array',
});

const getMobileNoticeById = reuseValidation(getNoticesById, {
  summary: 'Community Notices - detail',
  description: 'Reuses notices/services/getById.js as-is.',
});

module.exports = { getMobileNoticesList, getMobileNoticeById };
