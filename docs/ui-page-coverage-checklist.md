# UI Page Coverage Checklist

Status legend: `[ ]` not audited, `[/]` in progress, `[x]` fixed/verified.

## 1. Sales & POS Flow Screens

- [ ] Sales Dashboard / History (`/sales/index`, `/sales/history`)
- [ ] Walk-in POS Cart Screen (`new-walkin`, cart step)
- [ ] Walk-in Checkout Screen (`new-walkin`, checkout step)
- [ ] Walk-in Sale Success Screen (`new-walkin`, complete step)
- [ ] B2B POS Cart & Customer Selector Screen (`new-b2b`, cart step)
- [ ] B2B Checkout & Credit Terms Review Screen (`new-b2b`, checkout step)
- [ ] B2B Invoice Success Screen (`new-b2b`, complete step)
- [ ] Sale & Invoice Details / Receipt View (`/sales/[id]`)

## 2. Security & Lock Screens

- [ ] App Lock Screen / PIN Entry (`/lock`)
- [ ] App Security & Lock Settings (`/settings/app-lock`)
- [ ] Set / Change PIN Screen (`/settings/set-pin`)

## 3. Products Management Pages

- [ ] Products List Page (`/products/index`)
- [ ] Add Product Page (`/products/new`)
- [ ] Product Details Page (`/products/[id]/index`)
- [ ] Edit Product Page (`/products/[id]/edit`)

## 4. Customers Management Pages

- [ ] Customers List Page (`/more/customers/index`)
- [ ] Add Customer Page (`/more/customers/new`)
- [ ] Customer Details Page (`/more/customers/[id]/index`)
- [ ] Edit Customer Page (`/more/customers/[id]/edit`)
- [ ] Customer Statement & Ledger Page (`/more/customers/[id]/statement`)

## 5. Suppliers Management Pages

- [ ] Suppliers List Page (`/more/suppliers/index`)
- [ ] Add Supplier Page (`/more/suppliers/new`)
- [ ] Supplier Details Page (`/more/suppliers/[id]/index`)
- [ ] Edit Supplier Page (`/more/suppliers/[id]/edit`)
- [ ] Supplier Statement & Ledger Page (`/more/suppliers/[id]/statement`)

## 6. Purchases Management Pages

- [ ] Purchases List Page (`/more/purchases/index`)
- [ ] New Purchase Order Page (`/more/purchases/new`)
- [ ] Purchase Details Page (`/more/purchases/[id]`)

## 7. Expenses Management Pages

- [ ] Expenses List Page (`/more/expenses/index`)
- [ ] Add Expense Page (`/more/expenses/new`)
- [ ] Expense Details Page (`/more/expenses/[id]/index`)
- [ ] Edit Expense Page (`/more/expenses/[id]/edit`)

## 8. Staff Payroll & Salary Pages

- [ ] Salary & Staff List Page (`/more/salary/index`)
- [ ] Add Staff Member Page (`/more/salary/new`)
- [ ] Staff Profile & Salary Details Page (`/more/salary/[id]/index`)
- [ ] Edit Staff Member Page (`/more/salary/[id]/edit`)
- [ ] Pay Salary & Advance Payment Page (`/more/salary/[id]/pay`)

## 9. Onboarding & Initial Setup Pages

- [ ] Root / App Entry Page (`/index`)
- [ ] Onboarding Step 1 - Business Setup Page (`/onboarding/step-1`)
- [ ] Onboarding Step 2 - Currency & Tax Setup Page (`/onboarding/step-2`)
- [ ] Onboarding Step 3 - Finalize Setup Page (`/onboarding/step-3`)

## 10. Reports & Settings Pages

- [ ] Reports & Analytics Dashboard Page (`/more/reports/index`)
- [ ] More Modules Menu Page (`/more/index`)
- [ ] Settings Main Page (`/settings/index`)
- [ ] Thermal Printer Setup Page (`/settings/printer`)
- [ ] Database Backup & Restore Page (`/settings/backup`)

## 11. Overlays, Action Sheets & Modal Views

- [ ] Print & Share Invoice Action Sheet / Modal (`PrintActionSheet`)
- [x] Product Picker Sheet / Modal (`ProductPicker`)
- [x] Global Alert & Confirmation Modal (`AlertModal`)
- [x] Toast Notification Overlay (`ToastHost`)
