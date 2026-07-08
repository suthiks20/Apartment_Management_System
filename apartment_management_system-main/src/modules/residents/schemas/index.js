const postCreateResidents     = require('./create');
const getAllResidents          = require('./getAll');
const getResidentsById        = require('./getById');
const putUpdateResidents      = require('./update');
const deleteResidents         = require('./delete');
const getResidentsSummary     = require('./summary');
const postAddEmergencyContact = require('./addEmergencyContact');
const postAddVehicle          = require('./addVehicle');
const postAddPet              = require('./addPet');
const postCreateLease         = require('./createLease');
const getResidentsDashboard   = require('./dashboard');
const getResidentsExport      = require('./export');
const postImportPreview       = require('./importPreview');
const postImportConfirm       = require('./importConfirm');

module.exports = {
  postCreateResidents, getAllResidents, getResidentsById, putUpdateResidents, deleteResidents,
  getResidentsSummary,
  postAddEmergencyContact, postAddVehicle, postAddPet, postCreateLease, getResidentsDashboard,
  getResidentsExport, postImportPreview, postImportConfirm
};
