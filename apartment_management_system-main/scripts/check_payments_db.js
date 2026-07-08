const knexConfig = require('../config/knexConfig');
const Knex = require('knex');

(async () => {
  const knex = Knex(knexConfig);
  try {
    const [invoiceCount] = await knex('invoices').count('* as cnt');
    const [paymentCount] = await knex('payments').count('* as cnt');
    const [paidInvoiceCount] = await knex('invoices').where({ status: 'PAID' }).count('* as cnt');
    const [partialInvoiceCount] = await knex('invoices').where({ status: 'PARTIAL' }).count('* as cnt');
    const paymentsSample = await knex('payments').select('id', 'invoice_id', 'society_id', 'amount', 'payment_mode', 'status').limit(5);

    console.log('invoiceCount', invoiceCount.cnt);
    console.log('paidInvoiceCount', paidInvoiceCount.cnt);
    console.log('partialInvoiceCount', partialInvoiceCount.cnt);
    console.log('paymentCount', paymentCount.cnt);
    console.log('paymentsSample', JSON.stringify(paymentsSample, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await knex.destroy();
  }
})();
