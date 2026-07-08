exports.up = async knex => {
  const hasMaintHeads = await knex.schema.hasTable('maintenance_heads');
  if (!hasMaintHeads) {
    await knex.schema.createTable('maintenance_heads', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.string('head_name', 100).notNullable();
      table.string('head_type', 30).notNullable();
      table.string('calculation_basis', 30).notNullable().defaultTo('FLAT');
      table.decimal('amount', 12, 2).notNullable();
      table.boolean('gst_applicable').notNullable().defaultTo(false);
      table.decimal('gst_rate', 5, 2).notNullable().defaultTo(0);
      table.string('frequency', 20).notNullable().defaultTo('MONTHLY');
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.unique(['society_id', 'head_name']);
      table.index('society_id');
      table.index('created_at');
      table.index('is_active');
    });
  }

  const hasExpCats = await knex.schema.hasTable('expense_categories');
  if (!hasExpCats) {
    await knex.schema.createTable('expense_categories', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.string('category_name', 100).notNullable();
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.unique(['society_id', 'category_name']);
      table.index('society_id');
      table.index('is_active');
    });
  }

  const hasInvoices = await knex.schema.hasTable('invoices');
  if (!hasInvoices) {
    await knex.schema.createTable('invoices', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.integer('unit_id').notNullable().references('unit_id').inTable('units');
      table.uuid('resident_id').notNullable().references('id').inTable('residents');
      table.string('invoice_number', 30).unique().notNullable();
      table.string('billing_period', 20).notNullable();
      table.date('invoice_date').notNullable();
      table.date('due_date').notNullable();
      table.decimal('subtotal', 12, 2).notNullable().defaultTo(0);
      table.decimal('gst_amount', 12, 2).notNullable().defaultTo(0);
      table.decimal('penalty_amount', 12, 2).notNullable().defaultTo(0);
      table.decimal('total_amount', 12, 2).notNullable().defaultTo(0);
      table.decimal('paid_amount', 12, 2).notNullable().defaultTo(0);
      table.string('status', 20).notNullable().defaultTo('PENDING');
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('society_id');
      table.index('unit_id');
      table.index('resident_id');
      table.index('invoice_number');
      table.index('status');
      table.index('due_date');
      table.index('created_at');
      table.index(['society_id', 'status', 'due_date']);
    });
  }

  const hasLineItems = await knex.schema.hasTable('invoice_line_items');
  if (!hasLineItems) {
    await knex.schema.createTable('invoice_line_items', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('invoice_id').notNullable().references('id').inTable('invoices');
      table.uuid('maintenance_head_id').notNullable().references('id').inTable('maintenance_heads');
      table.string('description', 200).notNullable();
      table.decimal('quantity', 8, 3).notNullable().defaultTo(1);
      table.decimal('rate', 12, 2).notNullable();
      table.decimal('amount', 12, 2).notNullable();
      table.decimal('gst_rate', 5, 2).notNullable().defaultTo(0);
      table.decimal('gst_amount', 12, 2).notNullable().defaultTo(0);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('invoice_id');
      table.index('maintenance_head_id');
    });
  }

  const hasPayments = await knex.schema.hasTable('payments');
  if (!hasPayments) {
    await knex.schema.createTable('payments', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('invoice_id').notNullable().references('id').inTable('invoices');
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.integer('unit_id').notNullable().references('unit_id').inTable('units');
      table.timestamp('payment_date').notNullable().defaultTo(knex.fn.now());
      table.decimal('amount', 12, 2).notNullable();
      table.string('payment_mode', 30).notNullable();
      table.string('gateway_ref', 100).nullable();
      table.string('idempotency_key', 100).unique().notNullable();
      table.string('status', 20).notNullable().defaultTo('SUCCESS');
      table.string('receipt_url', 500).nullable();
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('invoice_id');
      table.index('society_id');
      table.index('unit_id');
      table.index('idempotency_key');
      table.index('status');
      table.index('created_at');
    });
  }

  const hasExpenses = await knex.schema.hasTable('expenses');
  if (!hasExpenses) {
    await knex.schema.createTable('expenses', table => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.integer('society_id').notNullable().references('society_id').inTable('societies');
      table.uuid('category_id').notNullable().references('id').inTable('expense_categories');
      table.uuid('vendor_id').nullable();
      table.date('expense_date').notNullable();
      table.string('description', 300).notNullable();
      table.decimal('amount', 12, 2).notNullable();
      table.decimal('gst_amount', 12, 2).notNullable().defaultTo(0);
      table.string('bill_url', 500).nullable();
      table.uuid('approved_by').nullable();
      table.string('rejection_reason', 500).nullable();
      table.string('status', 20).notNullable().defaultTo('PENDING');
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
      table.timestamp('deleted_at').nullable();
      table.uuid('created_by').nullable();
      table.uuid('updated_by').nullable();
      table.index('society_id');
      table.index('category_id');
      table.index('status');
      table.index('expense_date');
      table.index('created_at');
    });
  }
};

exports.down = async knex => {
  await knex.schema.dropTableIfExists('expenses');
  await knex.schema.dropTableIfExists('payments');
  await knex.schema.dropTableIfExists('invoice_line_items');
  await knex.schema.dropTableIfExists('invoices');
  await knex.schema.dropTableIfExists('expense_categories');
  await knex.schema.dropTableIfExists('maintenance_heads');
};
