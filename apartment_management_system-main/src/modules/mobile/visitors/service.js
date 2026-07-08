const createVisitorService = require('../../visitors/services/createVisitor');
const createInviteService = require('../../visitors/services/createInvite');
const getAllInvitesService = require('../../visitors/services/getAllInvites');

/**
 * Mobile Visitor Registration + Visitor QR - thin wrappers.
 * visitors/services/createVisitor.js, createInvite.js and getAllInvites.js
 * already return the {success, message, data} envelope this project's mobile
 * APIs use, so nothing is duplicated or reshaped here.
 */
function mobileVisitorsService(fastify) {
  const createVisitor = createVisitorService(fastify);
  const createInvite = createInviteService(fastify);
  const getAllInvites = getAllInvitesService(fastify);

  return {
    registerVisitor: ({ body, user, logTrace }) => createVisitor({ body, user, logTrace }),
    createVisitorQr: ({ body, user, logTrace }) => createInvite({ body, user, logTrace }),
    listVisitorQrCodes: ({ query, user, logTrace }) => getAllInvites({ query, user, logTrace }),
  };
}

module.exports = mobileVisitorsService;
