const { reuseValidation } = require('../common/schemaHelpers');
const getAllMeetings = require('../../meetings/schemas/getAll');
const getMeetingsById = require('../../meetings/schemas/getById');

const getMobileMeetingsList = reuseValidation(getAllMeetings, {
  summary: 'Meeting Details - list',
  description: 'Reuses meetings/services/getAll.js as-is.',
  dataType: 'array',
});

const getMobileMeetingById = reuseValidation(getMeetingsById, {
  summary: 'Meeting Details - detail',
  description: 'Reuses meetings/services/getById.js as-is.',
});

module.exports = { getMobileMeetingsList, getMobileMeetingById };
