const create = require("./create");
const getAll = require("./getAll");
const getById = require("./getById");
const update = require("./update");
const del = require("./delete");

const summary = require("./summary");

const createBlock = require("./createBlock");
const getBlocks = require("./getBlocks");

const heatmap  = require("./heatmap");
const parking  = require("./parking");
const detail   = require("./detail");

module.exports = {
create,
getAll,
getById,
update,
del,
summary,
createBlock,
getBlocks,
heatmap,
parking,
detail,
};
