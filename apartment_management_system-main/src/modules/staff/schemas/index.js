const postCreateStaff = require("./create");
const getAllStaff = require("./getAll");
const getStaffById = require("./getById");
const putUpdateStaff = require("./update");
const deleteStaff = require("./delete");
const getAllAttendance = require("./getAllAttendance");
const getAttendanceSummary = require("./getAttendanceSummary");
const createAttendance = require("./createAttendance");

module.exports = { postCreateStaff, getAllStaff, getStaffById, putUpdateStaff, deleteStaff, getAllAttendance, getAttendanceSummary, createAttendance };
