const create              = require('./create');
const getAll              = require('./getAll');
const getById             = require('./getById');
const update              = require('./update');
const del                 = require('./delete');

const summary             = require('./summary');

const addEmergencyContact = require('./addEmergencyContact');

const addVehicle          = require('./addVehicle');
const addPet              = require('./addPet');

const createLease             = require('./createLease');
const updateLease             = require('./updateLease');
const getAllLeases             = require('./getAllLeases');
const createTenantWithUser    = require('./createTenantWithUser');

const dashboard           = require('./dashboard');

const exportResidents     = require('./export');

const importPreview       = require('./importPreview');
const importConfirm       = require('./importConfirm');

const timeline            = require('./timeline');

const getAllVehicles      = require('./getAllVehicles');
const getAllPets          = require('./getAllPets');

const createVehicle       = require('./createVehicle');
const createPet           = require('./createPet');

const getInactiveOwners   = require('./getInactiveOwners');
const getTenantsForOwner  = require('./getTenantsForOwner');
const getParkingSlots     = require('./getParkingSlots');

const moveOut             = require('./moveOut');

const getQR               = require('./getQR');
const verifyResidentQR    = require('./verifyResidentQR');

module.exports = {
  create,
  getAll,
  getById,
  update,
  del,

  summary,

  addEmergencyContact,

  addVehicle,
  addPet,

  createLease,
  updateLease,
  getAllLeases,

  dashboard,

  exportResidents,

  importPreview,
  importConfirm,

  timeline,

  getAllVehicles,
  getAllPets,

  createVehicle,
  createPet,

  moveOut,

  getQR,
  verifyResidentQR,
  getInactiveOwners,
  getTenantsForOwner,
  getParkingSlots,
  createTenantWithUser,
};