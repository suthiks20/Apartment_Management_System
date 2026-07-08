const create                = require("./create");
const getAll                = require("./getAll");
const getById               = require("./getById");
const update                = require("./update");
const del                   = require("./delete");
const getAttendance         = require("./getAttendance");
const getAttendanceSummary  = require("./getAttendanceSummary");
const createAttendance      = require("./createAttendance");
const createStaffWithUser   = require("./createStaffWithUser");

module.exports = { create, getAll, getById, update, del, getAttendance, getAttendanceSummary, createAttendance, createStaffWithUser };
