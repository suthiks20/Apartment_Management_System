const schemas  = require('../schemas');
const handlers = require('../handlers');

module.exports = async fastify => {

  // DEV MOCK — remove when M11 auth is built
  fastify.addHook('preHandler', async (request) => {
    if (!request.user) {
      request.user = {
        user_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        role: 'ADMIN',
        society_id: 1
      };
    }
  });

  fastify.route({ method: 'POST',   url: '/invoices',                  schema: schemas.postCreateInvoice,          handler: handlers.createInvoice(fastify) });
  fastify.route({ method: 'GET',    url: '/invoices',                  schema: schemas.getAllInvoices,              handler: handlers.getAllInvoices(fastify) });
  fastify.route({ method: 'POST',   url: '/penalties',                 schema: schemas.postCreatePenalty,          handler: handlers.createPenalty(fastify) });
  fastify.route({ method: 'GET',    url: '/penalties',                 schema: schemas.getAllPenalties,             handler: handlers.getAllPenalties(fastify) });
  fastify.route({ method: 'GET',    url: '/payments',                  schema: schemas.getAllPayments,              handler: handlers.getAllPayments(fastify) });
  fastify.route({ method: 'GET',    url: '/invoices/:id',              schema: schemas.getInvoiceById,             handler: handlers.getInvoiceById(fastify) });
  fastify.route({ method: 'POST',   url: '/invoices/:id/payments',     schema: schemas.postCreatePayment,          handler: handlers.createPayment(fastify) });
  fastify.route({ method: 'GET',    url: '/invoices/:id/payments',     schema: schemas.getPaymentsByInvoice,       handler: handlers.getPaymentsByInvoice(fastify) });
  fastify.route({ method: 'POST',   url: '/maintenance-heads',         schema: schemas.postCreateMaintenanceHead,  handler: handlers.createMaintenanceHead(fastify) });
  fastify.route({ method: 'GET',    url: '/maintenance-heads',         schema: schemas.getAllMaintenanceHeads,     handler: handlers.getAllMaintenanceHeads(fastify) });
  fastify.route({ method: 'PUT',    url: '/maintenance-heads/:id',     schema: schemas.putUpdateMaintenanceHead,   handler: handlers.updateMaintenanceHead(fastify) });
  fastify.route({ method: 'DELETE', url: '/maintenance-heads/:id',     schema: schemas.deleteMaintenanceHead,      handler: handlers.deleteMaintenanceHead(fastify) });
  fastify.route({ method: 'POST',   url: '/expenses',                  schema: schemas.postCreateExpense,          handler: handlers.createExpense(fastify) });
  fastify.route({ method: 'GET',    url: '/expenses',                  schema: schemas.getAllExpenses,              handler: handlers.getAllExpenses(fastify) });
  fastify.route({ method: 'PUT',    url: '/expenses/:id/approve',      schema: schemas.putApproveExpense,          handler: handlers.approveExpense(fastify) });
  fastify.route({ method: 'POST',   url: '/expense-categories',        schema: schemas.postCreateExpenseCategory,  handler: handlers.createExpenseCategory(fastify) });
  fastify.route({ method: 'GET',    url: '/expense-categories',        schema: schemas.getAllExpenseCategories,    handler: handlers.getAllExpenseCategories(fastify) });
  fastify.route({ method: 'GET',    url: '/finance/dashboard',         schema: schemas.getFinanceDashboard,        handler: handlers.getFinanceDashboard(fastify) });
};