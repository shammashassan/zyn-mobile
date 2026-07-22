import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// ─── SETTINGS (key-value store for business profile) ──────
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
});

// ─── PRODUCT CATEGORIES ───────────────────────────────────
export const productCategories = sqliteTable('product_categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color'), // hex: '#3b82f6'
  icon: text('icon'), // lucide icon name
  createdAt: integer('created_at').notNull(),
});

// ─── PRODUCTS ─────────────────────────────────────────────
export const products = sqliteTable(
  'products',
  {
    id: text('id').primaryKey(),
    categoryId: text('category_id').references(() => productCategories.id),
    name: text('name').notNull(),
    sku: text('sku'),
    barcode: text('barcode'),
    unit: text('unit').notNull().default('piece'),
    costPrice: real('cost_price').notNull().default(0),
    sellingPrice: real('selling_price').notNull().default(0),
    stockQuantity: real('stock_quantity').notNull().default(0),
    lowStockAlert: real('low_stock_alert').default(5),
    imagePath: text('image_path'),
    description: text('description'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_products_barcode').on(table.barcode),
    index('idx_products_category').on(table.categoryId),
  ],
);

// ─── CUSTOMERS ────────────────────────────────────────────
export const customers = sqliteTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  balance: real('balance').notNull().default(0), // + = we owe them, - = they owe us
  notes: text('notes'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

// ─── SUPPLIERS ────────────────────────────────────────────
export const suppliers = sqliteTable('suppliers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  contactPerson: text('contact_person'),
  balance: real('balance').notNull().default(0), // how much we owe them
  notes: text('notes'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

// ─── SALES ────────────────────────────────────────────────
export const sales = sqliteTable(
  'sales',
  {
    id: text('id').primaryKey(),
    saleNumber: text('sale_number').notNull().unique(), // SALE-00001
    type: text('type').notNull().default('walkin'), // 'walkin' | 'b2b'
    customerId: text('customer_id').references(() => customers.id), // null for walk-in
    customerName: text('customer_name').notNull().default('Walk-in'),
    subtotal: real('subtotal').notNull(),
    discountType: text('discount_type').default('amount'), // 'amount' | 'percent'
    discountValue: real('discount_value').notNull().default(0),
    discountAmount: real('discount_amount').notNull().default(0),
    taxRate: real('tax_rate').notNull().default(0),
    taxAmount: real('tax_amount').notNull().default(0),
    total: real('total').notNull(),
    paymentMethod: text('payment_method').notNull(), // cash | card | transfer | credit
    amountPaid: real('amount_paid').notNull(),
    changeAmount: real('change_amount').notNull().default(0),
    status: text('status').notNull().default('completed'), // completed | credit | refunded
    notes: text('notes'),
    printedAt: integer('printed_at'), // last thermal print timestamp
    pdfPath: text('pdf_path'), // saved PDF path (B2B only)
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_sales_date').on(table.createdAt),
    index('idx_sales_customer').on(table.customerId),
    index('idx_sales_type').on(table.type),
  ],
);

// ─── SALE ITEMS ───────────────────────────────────────────
export const saleItems = sqliteTable(
  'sale_items',
  {
    id: text('id').primaryKey(),
    saleId: text('sale_id')
      .notNull()
      .references(() => sales.id, { onDelete: 'cascade' }),
    productId: text('product_id').references(() => products.id),
    productName: text('product_name').notNull(), // snapshot
    unit: text('unit').notNull(),
    quantity: real('quantity').notNull(),
    unitPrice: real('unit_price').notNull(), // snapshot at time of sale
    costPrice: real('cost_price').notNull(), // snapshot for profit calc
    discountAmount: real('discount_amount').notNull().default(0),
    total: real('total').notNull(),
  },
  (table) => [index('idx_sale_items_sale').on(table.saleId)],
);

// ─── PURCHASES (buying stock from suppliers) ──────────────
export const purchases = sqliteTable(
  'purchases',
  {
    id: text('id').primaryKey(),
    purchaseNumber: text('purchase_number').notNull().unique(), // PO-00001
    supplierId: text('supplier_id').references(() => suppliers.id),
    supplierName: text('supplier_name').notNull(),
    subtotal: real('subtotal').notNull(),
    discountAmount: real('discount_amount').notNull().default(0),
    taxAmount: real('tax_amount').notNull().default(0),
    total: real('total').notNull(),
    paymentMethod: text('payment_method').notNull().default('cash'),
    amountPaid: real('amount_paid').notNull(),
    status: text('status').notNull().default('received'), // received | partial | credit
    notes: text('notes'),
    printedAt: integer('printed_at'),
    pdfPath: text('pdf_path'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_purchases_date').on(table.createdAt),
    index('idx_purchases_supplier').on(table.supplierId),
  ],
);

// ─── PURCHASE ITEMS ───────────────────────────────────────
export const purchaseItems = sqliteTable('purchase_items', {
  id: text('id').primaryKey(),
  purchaseId: text('purchase_id')
    .notNull()
    .references(() => purchases.id, { onDelete: 'cascade' }),
  productId: text('product_id').references(() => products.id),
  productName: text('product_name').notNull(),
  unit: text('unit').notNull(),
  quantity: real('quantity').notNull(),
  unitCost: real('unit_cost').notNull(),
  total: real('total').notNull(),
});

// ─── EXPENSE CATEGORIES ───────────────────────────────────
export const expenseCategories = sqliteTable('expense_categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon'),
  color: text('color'),
  isDefault: integer('is_default', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull(),
});

// ─── EXPENSES ─────────────────────────────────────────────
export const expenses = sqliteTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    categoryId: text('category_id').references(() => expenseCategories.id),
    supplierId: text('supplier_id').references(() => suppliers.id),
    description: text('description').notNull(),
    amount: real('amount').notNull(),
    paymentMethod: text('payment_method').notNull().default('cash'),
    receiptPath: text('receipt_path'),
    date: integer('date').notNull(),
    notes: text('notes'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [index('idx_expenses_date').on(table.date)],
);

// ─── EMPLOYEES ────────────────────────────────────────────
export const employees = sqliteTable('employees', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role'),
  phone: text('phone'),
  salaryType: text('salary_type').notNull().default('monthly'),
  baseSalary: real('base_salary').notNull(),
  joinDate: integer('join_date').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notes: text('notes'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

// ─── SALARY PAYMENTS ──────────────────────────────────────
export const salaryPayments = sqliteTable(
  'salary_payments',
  {
    id: text('id').primaryKey(),
    employeeId: text('employee_id')
      .notNull()
      .references(() => employees.id),
    periodLabel: text('period_label').notNull(), // "June 2026"
    periodStart: integer('period_start').notNull(),
    periodEnd: integer('period_end').notNull(),
    baseSalary: real('base_salary').notNull(),
    bonuses: real('bonuses').notNull().default(0),
    deductions: real('deductions').notNull().default(0),
    netSalary: real('net_salary').notNull(),
    paymentDate: integer('payment_date').notNull(),
    paymentMethod: text('payment_method').notNull().default('cash'),
    status: text('status').notNull().default('paid'),
    notes: text('notes'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('idx_salary_employee').on(table.employeeId)],
);

// ─── STOCK MOVEMENTS (immutable audit trail) ──────────────
export const stockMovements = sqliteTable(
  'stock_movements',
  {
    id: text('id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    type: text('type').notNull(), // sale | purchase | adjustment | return | opening
    quantityChange: real('quantity_change').notNull(), // negative = out, positive = in
    quantityAfter: real('quantity_after').notNull(),
    referenceType: text('reference_type'), // 'sale' | 'purchase' | 'manual'
    referenceId: text('reference_id'),
    unitCost: real('unit_cost'),
    note: text('note'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('idx_stock_product').on(table.productId, table.createdAt)],
);

// ─── PAYMENTS (generic ledger — customer & supplier payment history) ──
// Not in the PRD's explicit §7 schema; added because §9.7/§9.8 require a
// payment history feed on both customer and supplier profiles, and this
// is the natural single table for both directions.
export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(),
  partyType: text('party_type').notNull(), // 'customer' | 'supplier'
  partyId: text('party_id').notNull(),
  amount: real('amount').notNull(),
  method: text('method').notNull().default('cash'),
  referenceType: text('reference_type'), // 'sale' | 'purchase' | 'standalone'
  referenceId: text('reference_id'),
  note: text('note'),
  date: integer('date').notNull(),
  createdAt: integer('created_at').notNull(),
});

// ─── RELATIONS (for Drizzle's relational query API) ────────
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(productCategories, {
    fields: [products.categoryId],
    references: [productCategories.id],
  }),
  stockMovements: many(stockMovements),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  customer: one(customers, { fields: [sales.customerId], references: [customers.id] }),
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, { fields: [saleItems.productId], references: [products.id] }),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  supplier: one(suppliers, { fields: [purchases.supplierId], references: [suppliers.id] }),
  items: many(purchaseItems),
}));

export const purchaseItemsRelations = relations(purchaseItems, ({ one }) => ({
  purchase: one(purchases, { fields: [purchaseItems.purchaseId], references: [purchases.id] }),
  product: one(products, { fields: [purchaseItems.productId], references: [products.id] }),
}));

export const employeesRelations = relations(employees, ({ many }) => ({
  salaryPayments: many(salaryPayments),
}));

export const salaryPaymentsRelations = relations(salaryPayments, ({ one }) => ({
  employee: one(employees, { fields: [salaryPayments.employeeId], references: [employees.id] }),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  product: one(products, { fields: [stockMovements.productId], references: [products.id] }),
}));

// ─── Inferred types ─────────────────────────────────────────
export type Setting = typeof settings.$inferSelect;
export type ProductCategory = typeof productCategories.$inferSelect;
export type NewProductCategory = typeof productCategories.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type Supplier = typeof suppliers.$inferSelect;
export type NewSupplier = typeof suppliers.$inferInsert;
export type Sale = typeof sales.$inferSelect;
export type NewSale = typeof sales.$inferInsert;
export type SaleItem = typeof saleItems.$inferSelect;
export type NewSaleItem = typeof saleItems.$inferInsert;
export type Purchase = typeof purchases.$inferSelect;
export type NewPurchase = typeof purchases.$inferInsert;
export type PurchaseItem = typeof purchaseItems.$inferSelect;
export type NewPurchaseItem = typeof purchaseItems.$inferInsert;
export type ExpenseCategory = typeof expenseCategories.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;
export type SalaryPayment = typeof salaryPayments.$inferSelect;
export type NewSalaryPayment = typeof salaryPayments.$inferInsert;
export type StockMovement = typeof stockMovements.$inferSelect;
export type NewStockMovement = typeof stockMovements.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
