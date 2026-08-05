# ZynMobile ERP — Product Requirements Document v2.0
 
> **Status:** Draft · **Target:** iOS + Android · **Framework:** Expo (React Native), managed workflow with a Development Build
> **Previous version:** v1.1
> **v2.0 Changes:** Removed all hardcoded package/SDK versions in favor of compatibility requirements · Rewrote the Thermal Printing spec as a capability contract instead of a named library · Added an "AI Coding Agent Requirements" section covering dependency rules, build validation, and acceptance criteria · Added a "Package Selection Policy" section · Added a "Definition of Done" section · Updated Implementation Phases to reference Expo Development Builds, EAS Build, and EAS Update instead of fixed tooling · General wording, consistency, and formatting pass · **No business logic, database schema, module behavior, or UX flow was changed except where a v1.1 decision was technically stale (all such cases are called out inline).**
 
---
 
## Table of Contents
 
1. [Executive Summary](#1-executive-summary)
2. [Product Vision & Goals](#2-product-vision--goals)
3. [Tech Stack — Compatibility Requirements](#3-tech-stack--compatibility-requirements)
4. [Architecture Overview](#4-architecture-overview)
5. [Single Business Model](#5-single-business-model)
6. [App Security — PIN & Biometric](#6-app-security--pin--biometric)
7. [Local Database Schema](#7-local-database-schema)
8. [Printing System](#8-printing-system)
9. [Module Specifications](#9-module-specifications)
   - 9.1 Onboarding & Business Setup
   - 9.2 Dashboard
   - 9.3 Products & Inventory
   - 9.4 Sales / POS (Walk-in)
   - 9.5 Sales — B2B / Customer Sales
   - 9.6 Purchases (Buying from Suppliers)
   - 9.7 Customer Management
   - 9.8 Supplier Management
   - 9.9 Expenses
   - 9.10 Salary & Payroll
   - 9.11 Reports & Statements
10. [UI/UX Design System](#10-uiux-design-system)
11. [Navigation Architecture](#11-navigation-architecture)
12. [Offline-First Strategy](#12-offline-first-strategy)
13. [Cloud Backup — Future](#13-cloud-backup--future)
14. [Implementation Phases](#14-implementation-phases)
15. [Non-Functional Requirements](#15-non-functional-requirements)
16. [AI Coding Agent Requirements](#16-ai-coding-agent-requirements)
17. [Package Selection Policy](#17-package-selection-policy)
18. [Definition of Done](#18-definition-of-done)
19. [Open Items](#19-open-items)
---
 
## 1. Executive Summary
 
**ZynMobile** is a standalone, offline-first mobile ERP for a single retail shop owner. It runs entirely on-device with zero internet dependency. One phone, one business, one owner.
 
The app covers the complete retail cycle:
 
- **In:** Products → Stock → Purchases from suppliers
- **Out:** Walk-in POS sales + B2B customer sales
- **Money:** Expenses → Salary → Reports
- **Documents:** Bluetooth thermal receipts for every sale and purchase; PDF invoices/statements additionally available for B2B sales, purchases, and reports
This document is written to be consumed directly by an AI coding agent (e.g. Claude Code, Cursor, Windsurf, Gemini CLI, Cline, Roo, Codex) as the single source of truth for generating the application. Wherever v1.1 pinned a specific package or SDK version, this version instead states the *capability* required and a *compatibility rule*, so the generated project always targets current, actively maintained tooling rather than whatever happened to be current on the PRD's writing date.
 
---
 
## 2. Product Vision & Goals
 
### Vision
 
"A shop owner's complete back-office — in their pocket, works without internet, prints in seconds."
 
### Goals
 
| Goal | Metric |
|------|--------|
| Speed | Any action in < 2 taps |
| Reliability | 100% offline — no network dependency |
| Simplicity | First sale recorded in < 3 minutes |
| Printing | Thermal receipt printed in < 5 seconds |
| Beauty | Feels like a premium consumer app, not enterprise software |
 
### Non-Goals (v1)
 
- No cloud sync or backup in v1 (local only)
- No multi-tenancy (single business per device)
- No user accounts or server auth
- No e-commerce or online store
- No double-entry accounting
- No Zyn ERP connection (ever — separate product)
- Walk-in POS sales never generate PDFs (thermal receipt only)
---
 
## 3. Tech Stack — Compatibility Requirements
 
Version numbers age out of date within months. This section replaces every hardcoded version from v1.1 with a **compatibility rule**. The coding agent resolves the actual version at project-generation time and must follow the [Package Selection Policy](#17-package-selection-policy) when a choice exists.
 
| Layer | Requirement | Rationale |
|-------|-------------|-----------|
| **Framework** | Latest stable Expo SDK available at project generation time, managed workflow | No Xcode/Android Studio required for day-to-day development; OTA updates via EAS Update |
| **Language** | TypeScript, latest version compatible with the selected Expo SDK | Type safety across the whole codebase |
| **Navigation** | Expo Router, latest version compatible with the selected Expo SDK | File-based routing; conceptually identical to a Next.js App Router setup |
| **UI Components** | A shadcn-style component system for React Native (e.g. the current actively-maintained equivalent of `rn-reusables`) | Familiar component API and theming model |
| **Styling** | NativeWind, latest version compatible with the selected Expo SDK | Tailwind-style utility classes in React Native |
| **Database** | SQLite via the Expo-maintained SQLite module | Zero-config, fully offline, bundled with Expo |
| **ORM** | Drizzle ORM, latest version with an official Expo SQLite (or equivalent maintained SQLite) driver | Free, open-source (MIT), type-safe, low-friction migrations |
| **State** | Zustand, latest stable version | Lightweight global state without boilerplate |
| **Server/Async State** | TanStack Query, latest stable major version | Loading/error/cache semantics even for a local database |
| **Validation** | Zod, latest stable major version | Schema validation shared across forms and repositories |
| **Thermal Print** | See [§8 Printing System](#8-printing-system) — capability contract, not a named package | Avoids locking the project to a single, possibly abandoned, library |
| **PDF** | Expo's print-to-file module + Expo's sharing module, latest versions compatible with the selected Expo SDK | HTML template → PDF → native share sheet |
| **Charts** | Any actively maintained React Native charting library that supports bar/line charts with touch interactions (e.g. the current maintained equivalent of `react-native-gifted-charts`) | Dashboard and report visuals |
| **Key-Value Storage** | MMKV, latest version compatible with the selected Expo SDK and Development Build | Fast synchronous storage for settings, PIN metadata, theme |
| **Security** | Expo's local authentication module + Expo's secure store module, latest versions | Biometric unlock + hardware-backed secret storage |
| **Icons** | `lucide-react-native`, latest version | Matches the shadcn/lucide icon language used elsewhere |
| **Dates** | `date-fns`, latest stable major version | Lightweight date utilities |
| **Images** | Expo's image-picker + image-manipulator modules, latest versions | Product photos, compression before storage |
| **Animation** | Reanimated + Gesture Handler, latest versions compatible with the selected Expo SDK | Smooth cart interactions, swipe-to-delete, shakes |
| **Safe Areas** | `react-native-safe-area-context`, latest version | Correct layout across notches/insets |
 
### Version Resolution Rule
 
Wherever this document would previously have named a fixed version (e.g. "Expo SDK 52", "NativeWind v4", "React Native 0.76"), the coding agent must instead:
 
1. Resolve the latest stable Expo SDK available at generation time.
2. Install the React Native version bundled with that Expo SDK — never pin React Native independently.
3. Install the latest version of every other library that is declared compatible with that Expo SDK / React Native pairing (via `npx expo install` where the package is Expo-managed, or via the package's own peer-dependency range otherwise).
4. Record the resolved versions in the generated `README.md` so the human owner knows exactly what was installed and when.
### Why Expo Managed Workflow + a Development Build?
 
Because the target user (the app's builder) does not maintain native iOS/Android projects by hand, the project should stay on Expo's managed workflow wherever possible:
 
- No hand-maintained Xcode project or Android Gradle config
- Over-the-air updates via EAS Update, without app-store resubmission for JS-only changes
- Cross-platform builds via `eas build`
The one deliberate exception: thermal Bluetooth printing (and any other native module without an Expo Go-compatible API) requires a **Development Build** rather than Expo Go. This is a one-time `eas build --profile development` setup per platform, not a departure from the managed workflow — Development Builds are still fully managed by EAS.
 
### Drizzle ORM Licensing
 
Drizzle ORM is MIT-licensed: no tiers, no usage limits, no paid features. A single `npm install drizzle-orm` (plus the appropriate SQLite driver) is sufficient.
 
---
 
## 4. Architecture Overview
 
```
┌──────────────────────────────────────────────────┐
│                ZynMobile App                     │
│                                                  │
│  ┌─────────────┐   ┌────────────────────────┐   │
│  │ Expo Router │   │  NativeWind + UI kit     │  │
│  │ (Routing)   │   │  (Components)            │  │
│  └──────┬──────┘   └────────────────────────┘   │
│         │                                        │
│  ┌──────▼──────────────────────────────────┐    │
│  │         Screen Components               │    │
│  │  Dashboard | POS | Products | Reports   │    │
│  └──────┬──────────────────────────────────┘    │
│         │                                        │
│  ┌──────▼──────────────────────────────────┐    │
│  │      TanStack Query (Data Layer)         │    │
│  │  useProducts() | useSales() | ...        │    │
│  └──────┬──────────────────────────────────┘    │
│         │                                        │
│  ┌──────▼──────────────────────────────────┐    │
│  │      Repositories (Business Logic)       │    │
│  │  products.repo | sales.repo | ...        │    │
│  └──────┬──────────────────────────────────┘    │
│         │                                        │
│  ┌──────▼──────────────────────────────────┐    │
│  │      Drizzle ORM + SQLite                │    │
│  │      /databases/zynmobile.db             │    │
│  └─────────────────────────────────────────┘    │
│                                                  │
│  ┌──────────────────────────────────────────┐   │
│  │  Zustand Stores                          │   │
│  │  cartStore | uiStore                     │   │
│  └──────────────────────────────────────────┘   │
│                                                  │
│  ┌──────────────┐   ┌───────────────────────┐   │
│  │  MMKV        │   │  Printing Service     │   │
│  │  Settings,   │   │  BluetoothThermal     │   │
│  │  PIN hash,   │   │  ──or──               │   │
│  │  Theme       │   │  PDF (print-to-file)  │   │
│  └──────────────┘   └───────────────────────┘   │
└──────────────────────────────────────────────────┘
```
 
### Repository Pattern
 
Screens never query the database directly. All database operations go through a `repository` function:
 
```typescript
// src/repositories/products.repo.ts
export async function getAllProducts() {
  return db.select().from(products).orderBy(products.name);
}
 
export async function getProductById(id: string) {
  return db.select().from(products).where(eq(products.id, id)).get();
}
 
export async function createProduct(data: NewProduct) {
  return db.insert(products).values({ id: uuid(), ...data }).returning().get();
}
```
 
Screens use TanStack Query hooks that wrap these:
 
```typescript
// src/hooks/useProducts.ts
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: () => getAllProducts(),
  });
}
```
 
This separation means adding cloud backup later only requires changing the repository layer — screens stay untouched. This principle is unchanged from v1.1 and remains the core architectural constraint of the whole app.
 
---
 
## 5. Single Business Model
 
### No Multi-Tenancy
 
There is one business per app install. No `business_id` column anywhere. No switcher. No tenants.
 
### Business Profile
 
Stored as a single row-per-key set in the `settings` table (key-value pairs) — not a switchable entity. Examples:
 
| key | value |
|-----|-------|
| `business_name` | Ahmed's Grocery |
| `business_currency` | INR |
| `currency_symbol` | ₹ |
| `tax_label` | GST |
| `tax_number` | 29XXXXX1234Z1ZX |
| `tax_rate` | 5 |
| `address` | 12 Market Street, Kozhikode |
| `phone` | +91 9876543210 |
| `logo_path` | /files/logo.jpg |
| `thermal_printer_address` | AA:BB:CC:DD:EE:FF |
| `receipt_footer` | Thank you! Visit again. |
| `app_pin_hash` | (bcrypt or equivalent hash, or null) |
| `app_lock_enabled` | false |
 
### What Happens on First Launch
 
No sign-up. No account. The app opens to a one-time setup wizard:
 
1. Business name + type
2. Currency + tax settings
3. Logo (optional)
   → Dashboard
The owner can always edit these later in Settings → Business Profile.
 
---
 
## 6. App Security — PIN & Biometric
 
### Philosophy
 
The phone's own lock screen is the primary security layer. The app provides an optional second layer — useful if the phone is shared or handed to staff.
 
### Lock Flow
 
```
App opens (foreground or from background)
        ↓
  Is app lock enabled? (from MMKV)
    ├── No  → Dashboard ✅
    └── Yes → Lock Screen
                ├── Biometric available? → Face ID / Fingerprint prompt
                │         ✅ → Dashboard
                │         ✗  → Show PIN entry
                └── No biometric → PIN entry (4 digits)
                          ✅ → Dashboard
                          ✗  → Shake + "Wrong PIN"
                              (5 wrong attempts → 30s cooldown)
```
 
### Implementation Contract
 
```typescript
// PIN stored as a salted hash — never plain text
// Secure store module (hardware-backed secure enclave) holds the hash
// Local authentication module drives Face ID / Fingerprint
 
async function verifyPin(inputPin: string): Promise<boolean> {
  const storedHash = await SecureStore.getItemAsync('app_pin_hash');
  return await verifyHash(inputPin, storedHash); // bcrypt or an equivalent, actively maintained hashing library
}
 
async function attemptBiometric(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock ZynMobile',
    fallbackLabel: 'Use PIN',
  });
  return result.success;
}
```
 
The specific hashing library is left to the [Package Selection Policy](#17-package-selection-policy); any actively maintained, audited password-hashing library that runs in a React Native/Expo environment (bcrypt-compatible or otherwise, e.g. a WebCrypto/Argon2-based alternative) is acceptable.
 
### Settings Options
 
- Enable / Disable app lock
- Set / Change PIN (4 digits)
- Enable biometric (if device supports it)
- Require lock after: Immediately / 1 min / 5 min / 30 min (grace period)
---
 
## 7. Local Database Schema
 
No `business_id` anywhere. Clean, simple tables. This schema is unchanged from v1.1 — it is technology-agnostic and does not need modernization.
 
```typescript
// db/schema.ts
 
// ─── SETTINGS (key-value store for business profile) ──────
export const settings = sqliteTable('settings', {
  key:   text('key').primaryKey(),
  value: text('value'),
});
 
// ─── PRODUCT CATEGORIES ───────────────────────────────────
export const productCategories = sqliteTable('product_categories', {
  id:        text('id').primaryKey(),
  name:      text('name').notNull(),
  color:     text('color'),           // hex: '#3b82f6'
  icon:      text('icon'),            // lucide icon name
  createdAt: integer('created_at').notNull(),
});
 
// ─── PRODUCTS ─────────────────────────────────────────────
export const products = sqliteTable('products', {
  id:            text('id').primaryKey(),
  categoryId:    text('category_id').references(() => productCategories.id),
  name:          text('name').notNull(),
  sku:           text('sku'),
  barcode:       text('barcode'),
  unit:          text('unit').notNull().default('piece'),
  costPrice:     real('cost_price').notNull().default(0),
  sellingPrice:  real('selling_price').notNull().default(0),
  stockQuantity: real('stock_quantity').notNull().default(0),
  lowStockAlert: real('low_stock_alert').default(5),
  imagePath:     text('image_path'),
  description:   text('description'),
  isActive:      integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt:     integer('created_at').notNull(),
  updatedAt:     integer('updated_at').notNull(),
});
 
// ─── CUSTOMERS ────────────────────────────────────────────
export const customers = sqliteTable('customers', {
  id:        text('id').primaryKey(),
  name:      text('name').notNull(),
  phone:     text('phone'),
  email:     text('email'),
  address:   text('address'),
  balance:   real('balance').notNull().default(0), // + = we owe them, - = they owe us
  notes:     text('notes'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
 
// ─── SUPPLIERS ────────────────────────────────────────────
export const suppliers = sqliteTable('suppliers', {
  id:            text('id').primaryKey(),
  name:          text('name').notNull(),
  phone:         text('phone'),
  email:         text('email'),
  address:       text('address'),
  contactPerson: text('contact_person'),
  balance:       real('balance').notNull().default(0), // how much we owe them
  notes:         text('notes'),
  createdAt:     integer('created_at').notNull(),
  updatedAt:     integer('updated_at').notNull(),
});
 
// ─── SALES ────────────────────────────────────────────────
export const sales = sqliteTable('sales', {
  id:             text('id').primaryKey(),
  saleNumber:     text('sale_number').notNull().unique(), // SALE-00001
  type:           text('type').notNull().default('walkin'), // 'walkin' | 'b2b'
  customerId:     text('customer_id').references(() => customers.id), // null for walk-in
  customerName:   text('customer_name').notNull().default('Walk-in'),
  subtotal:       real('subtotal').notNull(),
  discountType:   text('discount_type').default('amount'),  // 'amount' | 'percent'
  discountValue:  real('discount_value').notNull().default(0),
  discountAmount: real('discount_amount').notNull().default(0),
  taxRate:        real('tax_rate').notNull().default(0),
  taxAmount:      real('tax_amount').notNull().default(0),
  total:          real('total').notNull(),
  paymentMethod:  text('payment_method').notNull(),  // cash | card | transfer | credit
  amountPaid:     real('amount_paid').notNull(),
  changeAmount:   real('change_amount').notNull().default(0),
  status:         text('status').notNull().default('completed'), // completed | credit | refunded
  notes:          text('notes'),
  printedAt:      integer('printed_at'),     // last thermal print timestamp
  pdfPath:        text('pdf_path'),          // saved PDF path (B2B only)
  createdAt:      integer('created_at').notNull(),
  updatedAt:      integer('updated_at').notNull(),
});
 
// ─── SALE ITEMS ───────────────────────────────────────────
export const saleItems = sqliteTable('sale_items', {
  id:             text('id').primaryKey(),
  saleId:         text('sale_id').notNull().references(() => sales.id, { onDelete: 'cascade' }),
  productId:      text('product_id').references(() => products.id),
  productName:    text('product_name').notNull(),  // snapshot
  unit:           text('unit').notNull(),
  quantity:       real('quantity').notNull(),
  unitPrice:      real('unit_price').notNull(),    // snapshot at time of sale
  costPrice:      real('cost_price').notNull(),    // snapshot for profit calc
  discountAmount: real('discount_amount').notNull().default(0),
  total:          real('total').notNull(),
});
 
// ─── PURCHASES (buying stock from suppliers) ──────────────
export const purchases = sqliteTable('purchases', {
  id:              text('id').primaryKey(),
  purchaseNumber:  text('purchase_number').notNull().unique(), // PO-00001
  supplierId:      text('supplier_id').references(() => suppliers.id),
  supplierName:    text('supplier_name').notNull(),
  subtotal:        real('subtotal').notNull(),
  discountAmount:  real('discount_amount').notNull().default(0),
  taxAmount:       real('tax_amount').notNull().default(0),
  total:           real('total').notNull(),
  paymentMethod:   text('payment_method').notNull().default('cash'),
  amountPaid:      real('amount_paid').notNull(),
  status:          text('status').notNull().default('received'), // received | partial | credit
  notes:           text('notes'),
  printedAt:       integer('printed_at'),
  pdfPath:         text('pdf_path'),
  createdAt:       integer('created_at').notNull(),
  updatedAt:       integer('updated_at').notNull(),
});
 
// ─── PURCHASE ITEMS ───────────────────────────────────────
export const purchaseItems = sqliteTable('purchase_items', {
  id:          text('id').primaryKey(),
  purchaseId:  text('purchase_id').notNull().references(() => purchases.id, { onDelete: 'cascade' }),
  productId:   text('product_id').references(() => products.id),
  productName: text('product_name').notNull(),
  unit:        text('unit').notNull(),
  quantity:    real('quantity').notNull(),
  unitCost:    real('unit_cost').notNull(),
  total:       real('total').notNull(),
});
 
// ─── EXPENSE CATEGORIES ───────────────────────────────────
export const expenseCategories = sqliteTable('expense_categories', {
  id:        text('id').primaryKey(),
  name:      text('name').notNull(),
  icon:      text('icon'),
  color:     text('color'),
  isDefault: integer('is_default', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull(),
});
 
// Seeded defaults: Rent, Utilities, Transport, Maintenance, Marketing, Miscellaneous
 
// ─── EXPENSES ─────────────────────────────────────────────
export const expenses = sqliteTable('expenses', {
  id:            text('id').primaryKey(),
  categoryId:    text('category_id').references(() => expenseCategories.id),
  supplierId:    text('supplier_id').references(() => suppliers.id),
  description:   text('description').notNull(),
  amount:        real('amount').notNull(),
  paymentMethod: text('payment_method').notNull().default('cash'),
  receiptPath:   text('receipt_path'),
  date:          integer('date').notNull(),
  notes:         text('notes'),
  createdAt:     integer('created_at').notNull(),
  updatedAt:     integer('updated_at').notNull(),
});
 
// ─── EMPLOYEES ────────────────────────────────────────────
export const employees = sqliteTable('employees', {
  id:          text('id').primaryKey(),
  name:        text('name').notNull(),
  role:        text('role'),
  phone:       text('phone'),
  salaryType:  text('salary_type').notNull().default('monthly'),
  baseSalary:  real('base_salary').notNull(),
  joinDate:    integer('join_date').notNull(),
  isActive:    integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notes:       text('notes'),
  createdAt:   integer('created_at').notNull(),
  updatedAt:   integer('updated_at').notNull(),
});
 
// ─── SALARY PAYMENTS ──────────────────────────────────────
export const salaryPayments = sqliteTable('salary_payments', {
  id:            text('id').primaryKey(),
  employeeId:    text('employee_id').notNull().references(() => employees.id),
  periodLabel:   text('period_label').notNull(),   // "June 2026"
  periodStart:   integer('period_start').notNull(),
  periodEnd:     integer('period_end').notNull(),
  baseSalary:    real('base_salary').notNull(),
  bonuses:       real('bonuses').notNull().default(0),
  deductions:    real('deductions').notNull().default(0),
  netSalary:     real('net_salary').notNull(),
  paymentDate:   integer('payment_date').notNull(),
  paymentMethod: text('payment_method').notNull().default('cash'),
  status:        text('status').notNull().default('paid'),
  notes:         text('notes'),
  createdAt:     integer('created_at').notNull(),
});
 
// ─── STOCK MOVEMENTS (immutable audit trail) ──────────────
export const stockMovements = sqliteTable('stock_movements', {
  id:             text('id').primaryKey(),
  productId:      text('product_id').notNull().references(() => products.id),
  type:           text('type').notNull(), // sale | purchase | adjustment | return | opening
  quantityChange: real('quantity_change').notNull(), // negative = out, positive = in
  quantityAfter:  real('quantity_after').notNull(),
  referenceType:  text('reference_type'),   // 'sale' | 'purchase' | 'manual'
  referenceId:    text('reference_id'),
  unitCost:       real('unit_cost'),
  note:           text('note'),
  createdAt:      integer('created_at').notNull(),
});
```
 
### Indexes
 
```sql
CREATE INDEX idx_products_barcode    ON products(barcode);
CREATE INDEX idx_products_category   ON products(category_id);
CREATE INDEX idx_sales_date          ON sales(created_at);
CREATE INDEX idx_sales_customer      ON sales(customer_id);
CREATE INDEX idx_sales_type          ON sales(type);
CREATE INDEX idx_sale_items_sale     ON sale_items(sale_id);
CREATE INDEX idx_purchases_date      ON purchases(created_at);
CREATE INDEX idx_purchases_supplier  ON purchases(supplier_id);
CREATE INDEX idx_expenses_date       ON expenses(date);
CREATE INDEX idx_salary_employee     ON salary_payments(employee_id);
CREATE INDEX idx_stock_product       ON stock_movements(product_id, created_at);
```
 
---
 
## 8. Printing System
 
### Print Scope — What Gets Printed
 
This table is unchanged from v1.1 and remains the authoritative print-scope rule:
 
| Document | Thermal (default) | PDF | Notes |
|----------|:-----------------:|:---:|-------|
| Walk-in POS sale | ✅ | ❌ | Thermal only — fast, no customer details needed |
| B2B / Customer sale invoice | ✅ | ✅ | Full invoice with customer details |
| Purchase receipt | ✅ | ✅ | Stock received from supplier |
| Customer statement | ❌ | ✅ | PDF only — too long for thermal |
| Supplier statement | ❌ | ✅ | PDF only |
| Sales report | ❌ | ✅ | PDF only |
| P&L report | ❌ | ✅ | PDF only |
| Salary slip | ✅ | ✅ | Optional thermal |
 
### Thermal Printing — Capability Contract (not a named package)
 
v1.1 pinned `react-native-thermal-receipt-printer-image-qr`. That pin is removed. Instead, the coding agent selects the best actively maintained library **at the time the project is generated**, subject to the [Package Selection Policy](#17-package-selection-policy), and the chosen library must satisfy every capability below without exception:
 
**Protocol & connectivity**
- ESC/POS command support
- Bluetooth connectivity — both BLE (Bluetooth Low Energy) and Classic Bluetooth, since printer models vary
- Reliable connect / disconnect / reconnect lifecycle, including recovering from a printer that was powered off mid-session
**Content support**
- Plain text printing with column alignment (for the receipt templates in this document)
- Image printing (for logo printing on receipts, where a logo is set)
- QR code printing (for future use — e.g. linking to a digital copy of an invoice)
- Paper cut command, where the connected printer model supports it
**Hardware support**
- 58mm paper width printers
- 80mm paper width printers
- The full range of common ESC/POS-compatible portable Bluetooth thermal printers (the specific brand list in this document — MUNBYN, HPRT, Xprinter, iDPRT, RP-D10-class devices — is illustrative of the target hardware category, not an exhaustive certification list; see Open Item OI-10)
**Platform support**
- Android, via a Development Build (not Expo Go)
- iOS, via a Development Build (not Expo Go)
- Compatible with the latest stable Expo SDK at generation time
**Maintenance bar (hard requirement, not a preference)**
- The library must not be archived on its source repository
- The library must not be flagged as deprecated by its own maintainers or by its package registry listing
- The library must have no unresolved, blocking peer-dependency conflicts against the resolved Expo SDK / React Native pairing
- If the previously-preferred library fails any of the above at generation time, the coding agent must select a different, currently-maintained library that meets the full capability list, and must record that substitution and the reasoning in the generated README per the [Package Selection Policy](#17-package-selection-policy)
#### Printer Setup Flow
 
```
Settings → Printer → Scan for Bluetooth Devices
        List appears: [MUNBYN-001] [RP-80] [Xprinter-58]
        Tap device → Connect → "Printer connected ✅"
        Print Test Page → confirm output looks correct
        Printer address saved in MMKV
```
 
#### Print Trigger Flow
 
```
B2B Sale completed
    ↓
"Sale Saved! What next?"
  [🖨 Print Receipt]   ← default CTA (thermal)
  [📄 PDF Invoice]     ← secondary option
  [Skip]
```
 
#### Thermal Receipt Format (Walk-in Sale)
 
```
================================
        AHMED'S GROCERY
   12 Market Street, Kozhikode
     Tel: +91 9876 543210
================================
Date: 01 Jul 2026  Time: 14:32
Receipt: SALE-00043
--------------------------------
ITEM           QTY   PRICE   AMT
--------------------------------
Milk 1L        2 pc  ₹80    ₹160
Rice 5kg       1 pc  ₹350   ₹350
Sugar 1kg      3 pc  ₹45    ₹135
--------------------------------
TOTAL:                 ₹645
Payment: Cash
Received: ₹700     Change: ₹55
================================
   Thank you! Visit again.
================================
```
 
No customer name, no itemized tax breakdown (unless tax is enabled in Settings, in which case a Tax line is added before TOTAL) — kept intentionally minimal for speed.
 
#### Thermal Receipt Format (B2B Sale)
 
```
================================
        AHMED'S GROCERY
   12 Market Street, Kozhikode
     Tel: +91 9876 543210
     GST: 29XXXXX1234Z1ZX
================================
INVOICE: SALE-00042
Date: 01 Jul 2026  Time: 14:32
--------------------------------
Customer: Mohammed Ali
Phone:    +91 9876 000001
================================
ITEM           QTY   PRICE   AMT
--------------------------------
Basmati Rice   5 kg  ₹80    ₹400
Sunflower Oil  2 L   ₹130   ₹260
Sugar 1kg      3 pc  ₹45    ₹135
--------------------------------
Subtotal:              ₹795
Discount (5%):        -₹39
GST (5%):             +₹37
================================
TOTAL:                 ₹793
Payment: Cash
Received: ₹800     Change: ₹7
================================
  Status: PAID
================================
   Thank you! Visit again.
================================
```
 
#### Thermal Receipt Format (Purchase)
 
```
================================
        AHMED'S GROCERY
================================
PURCHASE: PO-00015
Date: 01 Jul 2026
--------------------------------
Supplier: Al-Baraka Wholesale
Phone:    +91 9800 000001
================================
ITEM           QTY   COST    AMT
--------------------------------
Basmati Rice   50 kg ₹65  ₹3,250
Sunflower Oil  24 L  ₹110 ₹2,640
--------------------------------
TOTAL:               ₹5,890
Paid: ₹5,890    Method: Cash
================================
  Stock Updated ✓
================================
```
 
#### Printing Service Contract (TypeScript, library-agnostic)
 
The service surface below is what screens depend on; the internal implementation swaps to whichever library satisfies the capability contract above.
 
```typescript
// src/services/printer.service.ts
// Import path depends on the library selected under the Package Selection Policy.
import { ThermalPrinterClient } from '@/lib/thermal-printer'; // thin wrapper around the chosen library
 
export class PrinterService {
  static async connect(): Promise<boolean> {
    const address = MMKV.getString('thermal_printer_address');
    if (!address) return false;
    return ThermalPrinterClient.connect(address);
  }
 
  static async printSaleReceipt(sale: SaleWithItems): Promise<void> {
    const connected = await this.connect();
    if (!connected) throw new Error('Printer not connected');
 
    // sale.type === 'walkin' uses the compact template (no customer block)
    // sale.type === 'b2b' uses the full invoice template (customer + tax block)
    const receiptText = sale.type === 'walkin'
      ? this.buildWalkinReceipt(sale)
      : this.buildB2BReceipt(sale);
 
    await ThermalPrinterClient.printText(receiptText);
    await ThermalPrinterClient.cutPaper();
  }
 
  static async printPurchaseReceipt(purchase: PurchaseWithItems): Promise<void> {
    const connected = await this.connect();
    if (!connected) throw new Error('Printer not connected');
 
    await ThermalPrinterClient.printText(this.buildPurchaseReceipt(purchase));
    await ThermalPrinterClient.cutPaper();
  }
 
  private static buildWalkinReceipt(sale: SaleWithItems): string {
    // Compact ESC/POS template — no customer block, minimal footer
    // ... (full builder implementation)
  }
 
  private static buildB2BReceipt(sale: SaleWithItems): string {
    // Full ESC/POS template — includes customer block + tax breakdown
    // ... (full builder implementation)
  }
}
```
 
The `@/lib/thermal-printer` wrapper module is the single seam where the underlying package is referenced. This keeps a future library swap (if the current pick is ever deprecated) to a one-file change.
 
### PDF Generation
 
**Capability required:** HTML-to-PDF rendering plus a native share sheet, via Expo-maintained modules (the print-to-file module and the sharing module), latest versions compatible with the selected Expo SDK.
 
**When used:**
 
- B2B invoice as PDF (WhatsApp, Email, Save to Files)
- Purchase receipt as PDF
- Any report or statement
**PDF Invoice Template:** Full-width A4 HTML with business logo, table, totals, payment info. Styled with inline CSS (no external stylesheets — the print module renders HTML in a headless WebView).
 
```typescript
// src/services/pdf.service.ts
export async function generateSalePDF(sale: SaleWithItems): Promise<string> {
  const html = buildInvoiceHTML(sale);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  // uri = cached PDF file path
  return uri;
}
 
export async function sharePDF(uri: string): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share Invoice',
    });
  }
}
```
 
### Print Action Sheet (reusable component)
 
Shown after B2B sale, purchase save, or from document detail:
 
```
╔══════════════════════════════╗
║  🖨  Print / Share           ║
╠══════════════════════════════╣
║  🖨 Thermal Print            ║  ← default (if printer connected)
║     Print to Bluetooth printer
║─────────────────────────────║
║  📄 Save / Share as PDF      ║
║     WhatsApp, Email, Files   ║
║─────────────────────────────║
║  ✖  Skip                    ║
╚══════════════════════════════╝
```
 
If no printer is connected, the thermal option shows: "No printer connected → Set up printer in Settings"
 
---
 
## 9. Module Specifications
 
Every module in this section is functionally identical to v1.1. No screens, fields, or business rules were altered; only wording was tightened where it improved clarity for an implementing agent.
 
---
 
### 9.1 Onboarding & Business Setup
 
**First Launch — One-Time Wizard (3 steps):**
 
```
Step 1 — Identity
  Business Name *
  Business Type: Retail / Wholesale / Service
  Business Logo (camera or gallery, optional)
 
Step 2 — Currency & Contact
  Currency (searchable: ₹ INR / د.إ AED / $ USD / £ GBP / € EUR ...)
  Phone (optional)
  Address (optional)
 
Step 3 — Tax Settings
  Tax enabled? (toggle — off by default)
  Tax label: GST / VAT / Tax / Custom
  Tax number (optional)
  Default tax rate: ___ %
  Receipt footer message (optional)
       ↓
  [Get Started →]
       ↓
  Dashboard (with empty-state tips)
```
 
Seeds default expense categories and confirms the database opened successfully → done.
 
---
 
### 9.2 Dashboard
 
**Header:** Business name + logo | Date | 🔔 (low stock / pending salary)
 
**Today's Summary (4 cards):**
 
```
┌──────────────────┬──────────────────┐
│  Today's Sales   │ Today's Expenses  │
│    ₹ 12,450      │    ₹ 2,300       │
│  18 transactions │   4 entries       │
├──────────────────┼──────────────────┤
│  Gross Profit    │  ⚠ Low Stock     │
│    ₹ 4,890       │   3 products      │
│   39% margin     │   Tap to view     │
└──────────────────┴──────────────────┘
```
 
**7-Day Sales Chart** (bar chart, tap bar = see that day's total). Toggle: Revenue / Profit / Expenses.
 
**Quick Actions:**
 
```
[+ New Sale]  [+ Purchase]  [+ Expense]  [+ Product]
```
 
**Recent Activity** (last 5 sales + last 3 expenses interleaved, time-sorted)
 
**Low Stock Alerts** (products below threshold, tap → product detail)
 
---
 
### 9.3 Products & Inventory
 
#### Product List
 
- Search (name, SKU, barcode)
- Filter: Category | Stock status (All / In Stock / Low / Out)
- Sort: Name / Price / Stock level
- Grid view (2 cols): image, name, price, stock badge
**Stock badges:** 🟢 In Stock · 🟡 Low · 🔴 Out of Stock
 
#### Add / Edit Product
 
```
Product Image (tap to add from camera or gallery)
Name *
Category (dropdown + "New category")
SKU (auto-generate: SKU-001 or manual)
Barcode (type or tap [📷 Scan])
Unit: piece | kg | liter | box | meter | dozen | other
Cost Price *
Selling Price *         ← shows margin: "Margin: 32%" below
Opening Stock
Low Stock Alert (default: 5)
Description (optional)
```
 
On save: creates a `stockMovements` record with type `opening`.
 
#### Stock Adjustment (from product detail)
 
```
Current Stock: 45 kg
Adjustment Type: [Add Stock ▲] [Remove Stock ▼] [Set Exact Quantity]
Quantity: ____
Reason: Manual / Damage / Return / Correction
Note: (optional)
[Save Adjustment]
```
 
Creates a `stockMovements` record. Never edits history.
 
#### Product Detail
 
- Image, name, category, SKU, barcode
- Cost / Selling / Margin
- Current stock + unit
- Stock movement history (last 10, all types)
- Action buttons: [Edit] [Adjust Stock] [Deactivate]
---
 
### 9.4 Sales / POS (Walk-in)
 
Fast, minimal. No PDF generated.
 
#### Cart Screen
 
**Product search / grid:**
 
```
[🔍 Search or scan barcode...]
 
[Milk 1L]  [Rice 5kg]  [Sugar 1kg]  [Bread]
  ₹80         ₹350        ₹45        ₹40
 [+Add]      [+Add]      [+Add]     [+Add]
```
 
Tap [+Add] → item appears in cart below with qty 1. Tap again → qty increments. Tap qty chip → inline number input.
 
**Cart section:**
 
```
CART (3 items)
─────────────────────────────────────
Milk 1L      [−] 2 [+]   ₹160   [🗑]
Rice 5kg     [−] 1 [+]   ₹350   [🗑]
Sugar 1kg    [−] 3 [+]   ₹135   [🗑]
─────────────────────────────────────
Subtotal: ₹645   [Discount]
TOTAL: ₹645          [Checkout →]
```
 
#### Checkout Screen
 
```
TOTAL: ₹ 645
 
Payment: [Cash] [Card] [Transfer]
 
Amount Received: [₹ _____]
Change: ₹ 0
 
[Complete Sale ✓]
```
 
No customer field. Auto-prints a thermal receipt on save (if a printer is connected) — no PDF option for walk-in sales.
 
#### Sale Complete
 
```
✅  Sale Recorded
    ₹ 645 — Cash
    Change: ₹ 55
 
    🖨 Printing receipt...       ← auto-fires if printer connected
       (or "🖨 Print Receipt" tap button if not auto-printed)
 
[+ New Sale]     [View Sale]
```
 
**Print behavior for walk-in sales:**
 
- If a thermal printer is connected → receipt prints automatically the moment the sale is saved, no extra tap needed
- If no printer is connected → a small "🖨 Print Receipt" button appears (retry once printer is set up); tapping with no printer connected routes to Settings → Printer
- There is intentionally **no PDF / Share option** on walk-in sales — thermal only, keeping the flow fast
Stock is deducted immediately. `stockMovements` records are created for each item.
 
---
 
### 9.5 Sales — B2B / Customer Sales
 
Same cart flow as walk-in, but with customer linking and printing.
 
#### Differences from Walk-in
 
1. **Customer field** appears at top of checkout:
   ```
   Customer: [Search customer...] [+ New]
   ```
2. **Credit payment** option → sale status = `credit`, customer balance updated
3. **Print prompt** appears after save (thermal or PDF)
#### B2B Checkout
 
```
Customer: Mohammed Ali (₹500 credit) ← shows outstanding balance
 
TOTAL: ₹ 793
 
Payment: [Cash] [Card] [Transfer] [Credit]
 
If Cash/Card/Transfer:
  Amount Received: [₹ ____]
  Change: ₹ 0
 
If Credit:
  Customer owes ₹793 (added to balance)
 
[Save Invoice ✓]
     ↓
Print / Share sheet appears
```
 
#### B2B Sale Detail
 
- Full invoice view
- Customer info
- Items table
- Payment status badge
- [🖨 Print Thermal] [📄 PDF] [Record Payment] [Refund]
#### Record Payment Against B2B Invoice
 
```
Invoice #SALE-00042
Outstanding: ₹ 793
 
Amount Received: [₹ ____]
Payment Method: [Cash ▼]
Date: [Today ▼]
Note: (optional)
[Record Payment]
```
 
Updates `customers.balance` and marks the invoice as paid/partial.
 
---
 
### 9.6 Purchases (Buying from Suppliers)
 
Records stock bought from suppliers.
 
#### Purchase List
 
- Date-sorted list
- Supplier name, total, status badge, PO number
- Filter: date range, supplier, status
- FAB: + New Purchase
#### New Purchase Screen
 
**Step 1 — Supplier**
 
```
Supplier: [Search supplier...] [+ New]
Date: [Today ▼]
```
 
**Step 2 — Items (same cart UX as sales)**
 
```
[🔍 Search product to add...]
 
ITEMS
─────────────────────────────────
Basmati Rice   50 kg   ₹65   ₹3,250  [🗑]
Sunflower Oil  24 L    ₹110  ₹2,640  [🗑]
─────────────────────────────────
Subtotal: ₹5,890
 
[+ Add Item]
```
 
Each item: select product → enter quantity → enter cost price (pre-filled with the product's current cost price, editable).
 
**Step 3 — Payment**
 
```
TOTAL: ₹ 5,890
 
Payment: [Cash] [Card] [Transfer] [Credit]
 
Amount Paid: [₹ ____]
Note: (optional)
 
[Save Purchase ✓]
```
 
On save:
 
- `purchases` record created
- `purchaseItems` records created
- `products.stockQuantity` updated for each item
- `products.costPrice` updated to the new cost price (weighted average or latest — configurable in settings; see OI-03)
- `stockMovements` records created (type: `purchase`)
- `suppliers.balance` updated if credit
- Print prompt appears
#### Purchase Detail
 
- PO number, date, supplier
- Items table with quantities and costs
- Total, payment status
- [🖨 Print Thermal] [📄 PDF]
---
 
### 9.7 Customer Management
 
#### Customer List
 
- Search by name, phone
- Balance badge: 🔴 Owes ₹X | 🟢 Credit ₹X | ⚪ Settled
- Sort: Name / Balance / Last purchase
#### Customer Profile
 
```
[Avatar — initials]
Mohammed Ali
+91 9876 000001
 
Balance: ₹ 1,200 owed   ← red if they owe, green if you owe them
Total Purchases: ₹ 45,200 (32 orders)
Last Purchase: 28 Jun 2026
 
[+ New B2B Sale]  [Record Payment]
 
─── Purchase History ───
SALE-00042   ₹793    01 Jul  CREDIT
SALE-00039   ₹1,450  28 Jun  PAID
...
 
─── Payment History ───
Payment       ₹500    Cash    30 Jun
...
```
 
#### Customer Statement (PDF only)
 
```
Period: Jun 2026
 
AHMED'S GROCERY
Customer Statement: Mohammed Ali
 
Date      Ref          Debit    Credit   Balance
─────────────────────────────────────────────────
01 Jun    Opening                        ₹0
05 Jun    SALE-00031   ₹1,200           ₹1,200
10 Jun    Payment               ₹1,000  ₹200
28 Jun    SALE-00039   ₹1,450           ₹1,650
30 Jun    Payment               ₹450    ₹1,200
─────────────────────────────────────────────────
Closing Balance:                        ₹1,200 DR
```
 
---
 
### 9.8 Supplier Management
 
#### Supplier Profile
 
- Name, phone, contact person, address
- Balance (how much we owe them)
- Purchase history
- Payment history
- [+ New Purchase] [Record Payment to Supplier]
- Supplier Statement PDF (same format as customer statement)
---
 
### 9.9 Expenses
 
#### Add Expense (optimized for speed — < 15 sec to log)
 
```
₹ [________]      ← Large amount field, keyboard opens immediately
 
Category: (icon grid bottom sheet)
  🏠 Rent    ⚡ Utilities   🚗 Transport
  🔧 Repairs  📢 Marketing  📦 Stock-related
  ➕ Other
 
Description: [___________]
 
Date: [Today] (tap to change)
 
Payment: [Cash] [Card] [Transfer]
 
Supplier: (optional, tap to search)
 
Receipt Photo: [📷] (optional)
 
[Save]
```
 
---
 
### 9.10 Salary & Payroll
 
#### Employee List → Employee Profile → Pay Salary
 
```
Employee: Rajan Kumar
Role: Cashier
Salary: ₹18,000/month
 
[Pay Salary for June 2026]
  Base:         ₹18,000
  + Bonus:      ₹ [500]
  - Deduction:  ₹ [  0]
  ──────────────────────
  Net:          ₹18,500
 
  Payment: Cash   Date: Today
  [Pay ₹18,500 ✓]
```
 
Salary slip can be printed thermally or shared as PDF (optional — see OI-05).
 
---
 
### 9.11 Reports & Statements
 
All reports are PDF-only (too long for thermal). Generated on demand.
 
#### Available Reports
 
1. **Sales Summary** — count, revenue, discounts, tax, payment method breakdown
2. **Profit & Loss** — revenue vs COGS vs expenses = net profit
3. **Inventory Report** — stock value at cost vs selling price, low stock list
4. **Expense Report** — by category, by date, by supplier
5. **Payroll Summary** — by employee, by period
6. **Customer Statement** — per customer (from customer profile)
7. **Supplier Statement** — per supplier (from supplier profile)
#### Date Range
 
Quick: Today / This Week / This Month / This Quarter / This Year / Custom
 
#### Report Screen Flow
 
```
Reports
─────────────────────────
[Period: This Month ▼]
 
[📊 Sales Summary     →]
[📈 Profit & Loss     →]
[📦 Inventory         →]
[💸 Expenses          →]
[👨 Payroll           →]
```
 
Tap any → Preview on screen with charts → [📄 Generate PDF] → Share sheet
 
---
 
## 10. UI/UX Design System
 
### Design Philosophy
 
- **Speed over decoration** — every tap should feel instant
- **Numbers at a glance** — ERP is about data; make it readable
- **One thumb** — all critical actions reachable from the bottom 60% of screen
- **Shopkeeper-grade simplicity** — if they can use WhatsApp, they can use this
### Color Palette (NativeWind)
 
```javascript
// tailwind.config.js
colors: {
  primary: {
    DEFAULT: '#2563eb',   // Blue 600 — buttons, links, active states
    light:   '#eff6ff',   // Blue 50  — tinted backgrounds
    dark:    '#1d4ed8',   // Blue 700 — pressed states
  },
  success: '#16a34a',     // Green  — paid, in stock, profit
  warning: '#d97706',     // Amber  — low stock, partial, pending
  danger:  '#dc2626',     // Red    — overdue, loss, out of stock, delete
  neutral: {
    50:  '#f8fafc',       // Page background
    100: '#f1f5f9',       // Card background (subtle)
    200: '#e2e8f0',       // Borders, dividers
    500: '#64748b',       // Secondary text
    900: '#0f172a',       // Primary text
  }
}
```
 
**Dark mode:** Full support via `dark:` variants. Background `#0f172a`, cards `#1e293b`.
 
### Typography (System fonts — no loading delay)
 
```
4xl (36px) — Hero totals (POS TOTAL)
3xl (30px) — Dashboard KPI numbers
2xl (24px) — Section totals
xl  (20px) — Screen titles
lg  (18px) — Card titles, product names
base(16px) — Body, form inputs
sm  (14px) — Secondary text, dates
xs  (12px) — Badges, labels, timestamps
```
 
### Spacing & Shape
 
```
Screen padding: px-4 (16px)
Card padding:   p-4  (16px)
Card radius:    rounded-2xl (16px)
Button radius:  rounded-xl  (12px)
Input radius:   rounded-lg  (8px)
Badges:         rounded-full
Base unit:      4px (p-1 = 4px)
```
 
### Key Interactions
 
- **Cart add:** Item count bounces (scale 1→1.2→1 in 150ms)
- **Sale complete:** Brief confetti burst (tasteful, 1.5s)
- **Delete:** Swipe-left reveals red delete button
- **Error:** Form field shakes (150ms horizontal oscillation)
- **Loading:** Skeleton screens, never spinners
- **Pull to refresh:** All list screens support it
All motion should use Reanimated (worklet-driven) rather than the legacy `Animated` API, so interactions stay on the UI thread and remain smooth on low-end Android devices.
 
---
 
## 11. Navigation Architecture
 
```
app/
├── _layout.tsx                      ← Root: DB init, migrations, PIN check
├── index.tsx                        ← Redirect: onboarding or tabs
├── onboarding/
│   ├── step-1.tsx                   ← Business identity
│   ├── step-2.tsx                   ← Currency & contact
│   └── step-3.tsx                   ← Tax settings
├── lock.tsx                         ← PIN / Biometric lock screen
├── (tabs)/
│   ├── _layout.tsx                  ← Bottom tab bar
│   ├── index.tsx                    ← Dashboard
│   ├── sales/
│   │   ├── index.tsx                ← Sales history (all types)
│   │   ├── new-walkin.tsx           ← Walk-in POS
│   │   ├── new-b2b.tsx              ← B2B / Customer sale
│   │   └── [id].tsx                 ← Sale detail
│   ├── products/
│   │   ├── index.tsx                ← Product list
│   │   ├── new.tsx
│   │   └── [id]/
│   │       ├── index.tsx            ← Product detail
│   │       └── edit.tsx
│   └── more/
│       ├── index.tsx                ← Module grid
│       ├── purchases/
│       │   ├── index.tsx
│       │   ├── new.tsx
│       │   └── [id].tsx
│       ├── customers/
│       │   ├── index.tsx
│       │   ├── new.tsx
│       │   └── [id].tsx
│       ├── suppliers/
│       │   ├── index.tsx
│       │   └── [id].tsx
│       ├── expenses/
│       │   ├── index.tsx
│       │   └── new.tsx
│       ├── salary/
│       │   ├── index.tsx
│       │   └── [id].tsx
│       └── reports/
│           └── index.tsx
└── settings/
    ├── index.tsx
    ├── business.tsx
    ├── printer.tsx                  ← Bluetooth printer setup
    └── backup.tsx                   ← Export / Import JSON
```
 
### Bottom Tab Bar
 
```
[ 🏠 Home ]  [ 💰 Sales ]  [ 📦 Products ]  [ ⋯ More ]
```
 
### Sales Tab — Choose Sale Type (Bottom Sheet)
 
Tap Sales tab →
 
```
What type of sale?
[🧾 Walk-in Sale]    ← quick POS, no customer, no receipt
[📋 B2B / Invoice]   ← customer linked, printable invoice
[📜 Sales History]   ← view all past sales
```
 
### More Tab — Module Grid
 
```
[ 🛒 Purchases  ]  [ 👥 Customers  ]
[ 🏭 Suppliers  ]  [ 💸 Expenses   ]
[ 👨 Salary     ]  [ 📊 Reports    ]
[ ⚙️ Settings   ]
```
 
---
 
## 12. Offline-First Strategy
 
Everything is local SQLite. The app works with:
 
- ✅ No Wi-Fi
- ✅ No SIM card
- ✅ Airplane mode
- ✅ Zero internet setup
### App Init Sequence
 
```typescript
// app/_layout.tsx
1. Check MMKV → theme, printer address, lock settings
2. Open SQLite DB
3. Run Drizzle migrations (idempotent, automatic)
4. Check if onboarding complete (settings.business_name exists?)
   → No: redirect to /onboarding/step-1
   → Yes: check app lock enabled?
         → Yes: redirect to /lock
         → No: render (tabs)
```
 
### Manual Backup / Restore (v1)
 
- **Export:** Serialize all tables to JSON → share via system share sheet (save to Files, send via WhatsApp, etc.)
- **Import:** Pick JSON file → validate schema → confirm → import all records
- This is the v1 "backup" story. Simple, works offline.
---
 
## 13. Cloud Backup — Future
 
> Not in v1. Designed so it can be added without changing any screen.
 
### When It's Added
 
The repository layer is the only thing that changes. A sync flag and timestamp are added to each table during a future migration.
 
### Options (to decide when implementing)
 
| Option | Complexity | Cost | Notes |
|--------|-----------|------|-------|
| Supabase (PostgreSQL) | Medium | Free tier available | REST + realtime, easy auth |
| Firebase Firestore | Low | Free tier available | JSON-native, easy setup |
| Custom Next.js API | Medium | Self-hosted | Full control, can share infra with Zyn ERP |
| iCloud / Google Drive | Low | Free | File-based backup, not true sync |
 
### Recommended Path
 
File-based backup to iCloud (iOS) / Google Drive (Android) first — simplest, free, no backend needed. True real-time sync later if needed.
 
---
 
## 14. Implementation Phases
 
### Phase 1 — Core Foundation
 
**Goal:** Working walk-in POS
 
- Expo project setup on the latest stable SDK (TypeScript, NativeWind, UI kit, Drizzle) via `create-expo-app` and `npx expo install`
- SQLite schema + Drizzle migrations
- Onboarding wizard
- Settings / Business profile
- Products module (full CRUD + categories + stock adjustment)
- Walk-in Sales / POS (cart → checkout → done)
- Dashboard (today snapshot + recent activity)
- Baseline tooling: TypeScript strict mode, ESLint (Expo's recommended config), Prettier
**Milestone:** Owner can add products and record walk-in sales offline ✅
 
### Phase 2 — B2B & Purchases
 
- Customer management
- B2B / Customer sales with print prompt
- Purchases module (buying from suppliers)
- First Development Build created via `eas build --profile development` (required from this phase on, because thermal Bluetooth printing needs native modules not present in Expo Go)
- Thermal printer setup + printing (B2B + purchases), per the [§8 capability contract](#8-printing-system)
- PDF generation (B2B invoices + purchase receipts)
- Supplier management
**Milestone:** Full buy→sell cycle with printable documents, running on a Development Build ✅
 
### Phase 3 — Money Tracking
 
- Expenses module (full CRUD + receipt photo)
- Salary & payroll
- Stock movement history (audit trail visible in product detail)
- Customer statement PDF
- Supplier statement PDF
**Milestone:** Complete financial picture — sales, expenses, payroll ✅
 
### Phase 4 — Reports & Polish
 
- Full reports module (P&L, sales summary, inventory, payroll)
- Report PDF export
- PIN lock + biometric
- Dark mode refinement
- Barcode scanner (products + POS)
- Manual JSON backup/restore
- Low stock notifications (local, no push)
- Performance audit + animation polish
- Full [Build Validation](#16-ai-coding-agent-requirements) pass: install, `expo doctor`, TypeScript, ESLint, Development Build, platform builds
- Production builds via EAS Build (Android AAB, iOS IPA) and store submission prep
- Set up EAS Update as the OTA channel for future JS-only patches
**Milestone:** Production-ready, submit to App Store + Play Store ✅
 
### Phase 5 — Cloud Backup (Future)
 
- Evaluate backup strategy (Firebase / Supabase / file-based)
- Implement chosen solution
- Settings → Cloud Backup screen
---
 
## 15. Non-Functional Requirements
 
### Performance
 
| Metric | Target |
|--------|--------|
| Cold start | < 2 seconds |
| Screen transitions | < 200ms |
| SQLite list query | < 30ms |
| Adding to cart | Instant (< 16ms) |
| Sale completion + stock update | < 300ms |
| Thermal print trigger to receipt | < 5 seconds |
| PDF generation | < 3 seconds |
 
### Storage
 
- Install size: < 35 MB
- Product images: Compressed to < 200KB each on save (image-manipulator module)
- SQLite: No practical limit for retail volumes (millions of rows fine)
### Accessibility
 
- Minimum touch target: 44×44pt
- Font scaling: Respects system font size
- Color contrast: WCAG AA minimum
- Screen reader labels on all interactive elements
### Device Support
 
- iOS: current major version and one version back at time of release (minimum hardware: a currently-supported iPhone SE-class device or newer)
- Android: current major API level and two levels back at time of release
- Both dark and light mode
- Exact minimum OS versions must be re-validated against the resolved Expo SDK's own minimum-support table at build time, since Expo periodically raises platform floors between SDK releases
### Localization
 
- Currency: Configurable per business
- Date/number: System locale via `Intl` APIs
- Language: English v1 · Arabic RTL in v2
---
 
## 16. AI Coding Agent Requirements
 
This section did not exist in v1.1. It exists specifically to make this PRD directly executable by an AI coding agent without producing a project that is broken, outdated, or unbuildable on day one.
 
### Dependency Rules
 
- Only maintained libraries may be added to the project.
- No deprecated packages (i.e. flagged as deprecated in their own `package.json`/registry metadata) may be added.
- No archived packages (i.e. the source repository is archived/read-only) may be added.
- No unresolved peer-dependency conflicts may remain in the final `package.json` / lockfile.
- No `npm audit` **critical** severity issues may remain that are attributable to an outdated library choice (as opposed to an unfixable transitive issue with no available patch).
- Prefer Expo-maintained libraries (the `expo-*` family) over third-party equivalents whenever an Expo-maintained option exists and meets the requirement.
- Prefer official React Native libraries (maintained under the `react-native-community` org or by Meta) over community forks when both exist and meet the requirement.
- Prefer libraries with a release within the last 12 months whenever a practical alternative exists; an older-but-stable library is acceptable only when no actively maintained alternative satisfies the required capability.
### Build Validation
 
Before considering the project complete, the coding agent **must** successfully run, in order:
 
1. `npm install` (or the project's chosen package manager equivalent)
2. `npx expo install` (to align all Expo-managed packages to the resolved SDK)
3. `npx expo-doctor` (or the current equivalent Expo diagnostics command)
4. `npx expo start` (Metro must start cleanly)
5. A Development Build (`eas build --profile development` or local equivalent)
6. An Android build
7. An iOS build
The project **must** install successfully without resorting to `--legacy-peer-deps` or `--force`. If a dependency graph cannot resolve cleanly without one of those flags, the offending package must be replaced per the [Package Selection Policy](#17-package-selection-policy) rather than forced.
 
### Acceptance Criteria
 
The generated project is considered complete only if **all** of the following hold:
 
- Dependencies install successfully (no forced flags)
- Metro bundler starts without errors
- `expo-doctor` (or equivalent) passes with no unresolved warnings
- TypeScript compiles with zero errors (`tsc --noEmit`)
- ESLint passes with zero errors
- The Development Build launches on at least one Android and one iOS target (device or simulator/emulator)
- The Android build completes
- The iOS build completes
- No dependency conflicts remain in the lockfile
- `README.md` contains complete setup instructions, including which Expo SDK and React Native version were resolved, and any package substitutions made under the Package Selection Policy
- `package-lock.json` (or the equivalent lockfile for the chosen package manager) exists and is committed
- No `TODO` / `FIXME` placeholders remain in shipped code paths
---
 
## 17. Package Selection Policy
 
Whenever this PRD leaves a technology choice open (which, after this revision, is most of them), the coding agent must apply this policy before adding the dependency:
 
1. **Verify active maintenance.** Check the package's most recent release date and recent commit activity. A package with no meaningful activity in over 12 months, with no clear reason (e.g. "stable, feature-complete, zero-dependency" utility libraries are an acceptable exception), should be treated with suspicion.
2. **Verify Expo SDK / React Native compatibility.** Confirm the package explicitly supports the resolved Expo SDK and the React Native version bundled with it — either via an official Expo compatibility table, an `expo` peer-dependency range, or documented community usage on the current SDK.
3. **Verify no unresolved peer-dependency conflicts.** Installing the package must not force a peer-dependency downgrade of any other required package in this PRD.
4. **Verify production suitability.** The package should have a track record of production use (star count, download count, and issue-tracker health are signals, not proof by themselves — read recent issues for unresolved crash-level bugs).
5. **Prefer the healthiest option when several packages satisfy the requirement.** "Healthiest" means, in rough priority order: officially Expo/React Native maintained > widely-adopted community standard with an active maintainer > newer library with strong momentum but a smaller track record > everything else.
6. **Avoid packages with open, unresolved, long-standing critical issues** (crashes, data loss, security) visible on the package's own issue tracker.
7. **Document the choice.** For every non-trivial package selected under an open capability contract (this applies especially to the thermal printing library, the shadcn-for-React-Native UI kit, and the charting library), record in the generated `README.md`:
   - The package chosen
   - The version resolved
   - Why it was chosen over alternatives considered
   - The date of selection (so a human reviewer can judge whether it's time to re-evaluate)
This policy exists because a single stale, force-installed dependency (as happened with the original hardcoded thermal-printing package in v1.1) is enough to break the whole build. Applying this policy at generation time, rather than pinning versions in the PRD, is the fix.
 
---
 
## 18. Definition of Done
 
The application is only complete when **all** of the following are true:
 
- All requested features from [§9 Module Specifications](#9-module-specifications) are implemented as written
- The project installs cleanly (see [§16 Build Validation](#16-ai-coding-agent-requirements))
- No peer-dependency conflicts remain
- No deprecated packages remain in any critical path (printing, database, security)
- The app runs on the latest stable Expo SDK at completion time
- The app runs on Android
- The app runs on iOS
- Bluetooth thermal printing works end-to-end (connect → print → cut) on at least one certified printer model
- SQLite persistence works (data survives an app restart)
- PDF generation and the native share sheet work
- Camera / gallery product-photo capture works
- Barcode scanning works (Phase 4)
- Biometric authentication works on a device that supports it, with a working PIN fallback
- Dark mode renders correctly across every screen
- Offline mode is verified: the app is fully functional with Wi-Fi and mobile data both disabled
- Manual JSON backup and restore both work and round-trip data correctly
---
 
## 19. Open Items
 
| # | Item | Priority | Phase |
|---|------|----------|-------|
| OI-01 | Expo SDK version — always resolve to latest stable at build time (superseded by [§3](#3-tech-stack--compatibility-requirements); tracked here as a standing rule, not a one-time decision) | P0 | Setup |
| OI-02 | Default Expo-maintained SQLite module vs. a faster third-party SQLite binding — assess at Phase 4 once performance is measured against real data volumes | P2 | Phase 4 |
| OI-03 | Weighted average vs latest-price for cost price update on purchase | P1 | Phase 2 |
| OI-04 | Walk-in receipt — confirm whether a tax line should show even when the business has tax disabled globally but a specific sale needs it | P3 | Phase 2 |
| OI-05 | Salary slip — thermal or PDF? Both or just PDF? | P2 | Phase 3 |
| OI-06 | Returns / Refunds flow — full module or simple void + restock? | P2 | Phase 4 |
| OI-07 | Multi-currency per transaction (for import/export stock) | P3 | Future |
| OI-08 | Cloud backup strategy selection | P2 | Phase 5 |
| OI-09 | Arabic RTL support | P3 | Phase 5 |
| OI-10 | Thermal printer brands to certify against the [§8 capability contract](#8-printing-system) — MUNBYN, HPRT, Xprinter confirmed as target hardware; final certified list to be produced during Phase 2 QA using whichever library is selected under the Package Selection Policy | P1 | Phase 2 |
| OI-11 | *(new in v2.0)* If the coding agent substitutes any package listed under §3 or §8 due to the Package Selection Policy, that substitution must be reviewed by the product owner before Phase 2 sign-off | P1 | Phase 2 |
 
---
 
*ZynMobile ERP PRD v2.0 — All business requirements preserved from v1.1; technology guidance modernized to compatibility rules and capability contracts so the document does not go stale. Ready for AI-agent-driven Phase 1 scaffolding.*