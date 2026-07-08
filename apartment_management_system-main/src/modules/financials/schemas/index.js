const postCreateInvoice         = require('./createInvoice');
const getAllInvoices             = require('./getAllInvoices');
const getInvoiceById            = require('./getInvoiceById');
const postCreatePenalty          = require('./createPenalty');
const getAllPenalties            = require('./getAllPenalties');
const getAllPayments            = require('./getAllPayments');
const postCreatePayment         = require('./createPayment');
const getPaymentsByInvoice      = require('./getPaymentsByInvoice');
const postCreateMaintenanceHead = require('./createMaintenanceHead');
const getAllMaintenanceHeads     = require('./getAllMaintenanceHeads');
const putUpdateMaintenanceHead  = require('./updateMaintenanceHead');
const deleteMaintenanceHead     = require('./deleteMaintenanceHead');
const postCreateExpense         = require('./createExpense');
const getAllExpenses             = require('./getAllExpenses');
const putApproveExpense         = require('./approveExpense');
const postCreateExpenseCategory = require('./createExpenseCategory');
const getAllExpenseCategories    = require('./getAllExpenseCategories');
const getFinanceDashboard       = require('./getFinanceDashboard');

module.exports = {
  postCreateInvoice,
  getAllInvoices,
  getInvoiceById,
  postCreatePenalty,
  getAllPenalties,
  postCreatePayment,
  getPaymentsByInvoice,
  postCreateMaintenanceHead,
  getAllMaintenanceHeads,
  putUpdateMaintenanceHead,
  deleteMaintenanceHead,
  postCreateExpense,
  getAllExpenses,
  putApproveExpense,
  postCreateExpenseCategory,
  getAllExpenseCategories,
  getFinanceDashboard,
};
