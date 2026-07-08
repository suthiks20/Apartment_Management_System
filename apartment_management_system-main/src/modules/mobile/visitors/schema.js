// Reuses the existing visitors module schemas verbatim - no validation duplicated.
const postMobileVisitorRegister = require('../../visitors/schemas/createVisitor');
const postMobileVisitorQr = require('../../visitors/schemas/createInvite');
const getMobileVisitorQrList = require('../../visitors/schemas/getAllInvites');

module.exports = { postMobileVisitorRegister, postMobileVisitorQr, getMobileVisitorQrList };
