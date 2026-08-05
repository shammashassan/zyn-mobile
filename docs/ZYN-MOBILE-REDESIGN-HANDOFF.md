# Zyn Mobile redesign handoff

This document is the working brief for the next agent continuing the Zyn Mobile redesign. Read it before changing code. Implement one module at a time, exactly as the user requests, and preserve all existing business behavior.

## Pasteable prompt for the next agent

You are continuing the Zyn Mobile redesign in this repository. Read `docs/ZYN-MOBILE-REDESIGN-HANDOFF.md` first, then inspect the current worktree before editing.

Your first action is an audit, not an implementation. Check `git status`, inspect the current route files, compare the “Current implementation status” and route inventory in this document with the actual code, and identify what is truly complete, partial, or pending. Then report:

1. What is already implemented and where.
2. What is incomplete or inconsistent with this handoff.
3. The single best next module to redesign, with a short reason.
4. A concise screen map and implementation checklist for that recommended module.

If the user has already named a module, audit that module first and implement only that module after the audit. If the user has not named a module, stop after the audit and recommendation and ask which module to proceed with. Do not edit code during the audit, and do not redesign unrelated modules in the same turn.

Preserve the existing SQLite/Drizzle data layer, React Query queries and mutations, Zustand state, authentication, permissions, validation, API contracts, repository methods, and route behavior. This is a UX and presentation redesign, not a business-logic rewrite. Do not change route paths unless the user explicitly asks. Do not use placeholder data where real hooks already exist.

Use test-driven development: add or update a focused test before implementation, run it red when practical, implement the smallest UI change, then run it green. Prefer pure helper tests and source-contract tests when a full React Native test harness is unavailable. Never place test files inside `app/`; Expo Router treats every file there as a route. Keep tests in `tests/` or next to source files as `*.test.js` outside `app/`.

After implementation, verify the focused tests, typecheck, lint, and an Android export. Report the commands and their actual results. Review the diff for accidental data-layer or route changes. Do not commit unless the user asks.

### Required audit response format

Use this compact format before any implementation:

```text
Current checkpoint
- Complete:
- Partial:
- Pending:
- Unexpected or risky differences:

Recommended next module
- Module:
- Why now:
- Routes:
- Primary user outcomes:
- Planned screens/actions:
- Tests to add or update:
```

## Product direction

Zyn Mobile should feel like a calm, premium operating system for a small business: editorial hierarchy, fast operational actions, strong scanning and search affordances, clear financial language, and confident empty/loading/error states. Avoid a generic dashboard refresh made only of larger text, random gradients, or decorative cards.

### Visual language

- Warm light background around `#f8fafc`; dark mode around `#0b0f19` with surfaces around `#131927`.
- Ink text in light mode around `#0f172a`; muted text around `#64748b`; dark-mode text should retain readable contrast.
- Electric indigo is the primary action family (`#2563eb` / `#1d4ed8`).
- Semantic colors: success/emerald (`#16a34a`), warning/amber (`#d97706`), danger/rose (`#dc2626`). Never communicate status by color alone.
- Use semantic theme tokens instead of scattering raw colors through screens.
- Spacing rhythm: 4, 8, 12, 16, 20, 24, 28, 32. Give cards real outer margin and inner padding.
- Card radii are generous (roughly 24–32); buttons 14–16; inputs 12–16. Clip decorative shapes inside rounded cards with `overflow: 'hidden'`.
- Minimum touch target is 44×44 points. Add accessibility labels and hints for icon-only buttons.
- Motion should be purposeful: 150–300 ms transitions, subtle spring/opacity/translate, meaningful haptics only, and a reduced-motion path.

### UX rules

- Put the primary action where the thumb expects it and keep destructive actions visually separated.
- Prefer progressive disclosure: summary first, then detail, then advanced filters or editing.
- Use one clear search/filter model per screen. Do not create multiple competing filter bars.
- Make money, dates, stock levels, payment state, and customer identity scannable.
- Support keyboard/safe-area behavior, dynamic text, loading skeletons, friendly empty states, recoverable errors, and success feedback.
- Keep forms short at first; reveal optional fields only when needed. Validate near the field and preserve entered values on recoverable errors.

## Current implementation status

The baseline UI updates were committed in `a932cbb` (`chore: save current mobile UI updates`). The redesign work below is intentionally still in the worktree so the owner can review or commit it later. Preserve unrelated dirty files.

### Completed or substantially implemented

1. **Dashboard** (`app/(tabs)/index.tsx`)
   - Operating Brief header, date, notification affordance, revenue hero, margin, KPI cards, priority queue, trend, quick launch, activity, and low-stock surfaces.
   - Decorative hero circles are clipped inside the rounded hero card; the hero has explicit outer spacing and inner padding.
   - Presentation helpers: `src/components/dashboard/dashboard-health.ts` with `src/components/dashboard/dashboard-health.test.js`.
   - Layout contract: `tests/dashboard-hero-layout.test.js`.

2. **Walk-in POS core**
   - `src/components/pos/product-picker.tsx`: category-led product browser, search, barcode action, rich product cards, stock/price visibility, and empty state.
   - `app/(tabs)/sales/new-walkin.tsx`: Sell header, product browser, sticky/floating cart summary, and preserved checkout flow.
   - `src/components/pos/cart-line.tsx`: larger, accessible quantity controls.
   - `src/components/pos/pos-cart-summary.ts` and `tests/pos-cart-summary.test.js`.

3. **Sales hub and history**
   - `app/(tabs)/sales/index.tsx`: Sales desk with Quick sale, Invoice, and Sales activity navigation.
   - `app/(tabs)/sales/history.tsx`: Sales activity summary with All, Walk-in, and Invoices filters.
   - `tests/sales-surfaces.test.js`.

4. **B2B customer action**
   - `app/(tabs)/sales/new-b2b.tsx`: compact UserPlus icon button beside customer search, preserving the existing `returnTo: 'b2b'` behavior.
   - The shared product browser also improves the B2B product-picking surface. A full B2B invoice visual pass is still pending.

5. **Sale detail**
   - `app/(tabs)/sales/[id].tsx`: summary-first Sale summary hero, line items, payment timeline summary, and preserved print/share/payment/refund behavior.
   - Receipt actions are now explicit cards with accessible labels: “Print or share receipt” and “Refund sale”; refund copy is visually marked as destructive.
   - `tests/sale-detail.test.js` and `tests/sale-actions.test.js`.

6. **Expo Router compatibility**
   - `app/_layout.tsx` imports `ThemeProvider`, `DarkTheme`, and `DefaultTheme` from `expo-router/react-navigation` rather than external `@react-navigation/*` imports.
   - Keep this migration. Do not permanently hide the SDK check with `EXPO_ROUTER_DISABLE_RN_NAVIGATION_CHECK=1`.
   - Reference: https://docs.expo.dev/router/migrate/sdk-55-to-56/
   - Contract test: `tests/router-imports.test.js`.

## Route and page inventory

Use this inventory to scope work. “Done” means a substantial redesign exists; it does not mean every edge case is finished.

| Module | Routes | Status | Intended direction |
| --- | --- | --- | --- |
| Entry/auth | `app/index.tsx`, `app/lock.tsx` | Substantially done | Premium, quick entry; PIN security keypad, biometric trigger, shake animation. |
| Onboarding | `app/onboarding/_layout.tsx`, `step-1.tsx`, `step-2.tsx`, `step-3.tsx` | Substantially done | Short progressive setup, business details, currency/contact, tax settings & receipt footer. |
| Dashboard | `app/(tabs)/index.tsx` | Substantially done | Operating Brief: revenue, health, priority queue, trend, quick launch, activity, low stock. |
| Sales hub | `app/(tabs)/sales/index.tsx` | Substantially done | Sales desk with three obvious paths: Quick sale, Invoice, Sales activity. |
| Walk-in sale | `app/(tabs)/sales/new-walkin.tsx` | Substantially done | Fast search/scan, category browsing, cart summary, checkout. |
| B2B invoice | `app/(tabs)/sales/new-b2b.tsx` | Substantially done | Customer identity, payment terms, due date calculator, product browser, invoice review & receipt sheet. |
| Sale history | `app/(tabs)/sales/history.tsx` | Substantially done | Activity summary, segmented filters, searchable transaction list, status and amount scanning. |
| Sale detail | `app/(tabs)/sales/[id].tsx` | Substantially done | Summary-first detail, line items, payment state, print/share, refund with confirmation. |
| Products | `app/(tabs)/products/index.tsx`, `new.tsx`, `[id]/index.tsx`, `[id]/edit.tsx` | Substantially done | Catalog health, search/filter, stock badge, quick edit, stock adjustment, product detail. |
| Customers | `app/(tabs)/more/customers/index.tsx`, `new.tsx`, `[id]/index.tsx`, `[id]/statement.tsx` | Substantially done | Relationship-led list/profile, balance, lifetime value, visit history, quick invoice/payment/contact, statement. |
| Suppliers | `app/(tabs)/more/suppliers/index.tsx`, `new.tsx`, `[id]/index.tsx`, `[id]/statement.tsx` | Substantially done | Customer-profile counterpart focused on payables, purchase history, and supplier statement. |
| Purchases | `app/(tabs)/more/purchases/index.tsx`, `new.tsx`, `[id].tsx` | Substantially done | Receipt-oriented purchase flow, supplier context, receiving status, line-level stock impact. |
| Expenses | `app/(tabs)/more/expenses/index.tsx`, `new.tsx`, `[id]/edit.tsx` | Substantially done | Timeline/cards by category and payment state; progressive add/edit form. |
| Reports | `app/(tabs)/more/reports/index.tsx` | Substantially done | Insight-led period dashboard with KPI narrative, charts, drill-down, and export affordance. |
| Salary/team | `app/(tabs)/more/salary/index.tsx`, `new.tsx`, `[id]/index.tsx`, `[id]/pay.tsx` | Substantially done | Employee list, salary detail, payroll health metrics, pay flow with adjustments, receipt sheet & history. |
| More hub | `app/(tabs)/more/index.tsx` | Substantially done | Domain sections (Operations, Relationships, Finance & Team, System) with editorial cards & icons. |
| Settings | `app/settings/_layout.tsx`, `index.tsx`, `printer.tsx`, `backup.tsx`, `app-lock.tsx`, `set-pin.tsx` | Substantially done | Business profile, thermal printer setup, PIN lock & biometrics, JSON data backup & restore. |

## Module-by-module wireframe briefs

### B2B invoice

Header: back, “New invoice”, draft state. Customer row: search customer field with barcode/scan affordance and compact UserPlus icon action. Below: selected customer summary with credit/terms when available. Main body: category/search product browser, invoice line items, subtotal/tax/discount, payment terms, due date, notes. Bottom: sticky total and “Review invoice” primary action. Review screen: invoice identity, customer, items, totals, terms, and confirm/save/print actions. Empty and error states must preserve the customer/product workflow.

### Products

Header: Products, search, scan, add. Summary strip: total products, low stock, out of stock. Filter sheet: category, stock state, active/inactive. List rows/cards show product name, SKU, price, stock, and a compact stock status. Detail shows price, cost/margin, stock, variants, recent movement, and edit/adjust actions. New/edit uses progressive sections and inline validation. Use a clear FAB or header add action, not both at once.

### Customers

List: customer count, search, filter, add. Rows show name, phone, balance, last activity, and a status cue. Profile hero: identity, contact actions, current balance, lifetime sales, visits. Sections: recent sales, payment history, notes, and statement. Primary actions: new invoice/sale, record payment, call/message. New customer should be short first; optional address/tax fields can expand.

### Suppliers

Mirror customer information architecture but use payable language: supplier balance, purchase history, due amounts, statement, call/message, and create purchase. Make the relationship to stock receiving obvious.

### Purchases/inventory

List should make receiving state and total value scannable. New purchase starts with supplier, then products/quantities/cost, then receiving and payment. Detail shows stock impact, supplier, payment, and receipt actions. Avoid hiding stock changes behind decorative cards.

### Expenses

Use a chronological or grouped expense feed with category, amount, payment status, and date visible at a glance. New expense begins with amount/category/date and progressively reveals method, vendor, notes, and attachment. Detail/edit keeps a clear delete or archive confirmation separate from save.

### Reports

Start with period chips and a narrative (“Revenue is up/down…”) before charts. Use two or three high-value charts only, with accessible text summaries and tap targets. Provide drill-down into sales/products/customers and an export action. Avoid chart decoration without a decision attached.

### Salary/team

List employees and payroll state. Employee detail shows salary, payment history, attendance/notes if already supported by data, and a primary Pay action. Pay flow confirms amount, period, method, and resulting status. Preserve existing permissions around payroll.

### Settings and security

Organize settings into Account & business, Operations, Security, Data, and Appearance. Printer screens should show connection state and a test-print action. Backup should show last backup, destination/status, and an explicit restore confirmation. PIN/app-lock screens must be calm, secure, and keyboard-safe.

### Entry/onboarding/lock

Keep onboarding progressive and short. The lock screen should surface the PIN/biometric action immediately, provide a recoverable error, and never leak protected business data before unlock.

## Implementation contract for every module

1. Inspect the exact route files and follow their existing hooks, stores, repository calls, and navigation params.
2. Write a screen map: entry point, list, create/edit, detail, empty, loading, error, success, and destructive-confirmation states.
3. Define semantic visual tokens and reuse existing UI primitives before introducing a new primitive.
4. Add focused tests first. Test pure formatting/state helpers, navigation labels, required actions, and layout contracts. Avoid brittle snapshots.
5. Implement presentation changes in the route/component layer. Keep data and business logic untouched.
6. Verify 44×44 touch targets, icon labels, contrast, dynamic text, safe areas, keyboard behavior, reduced motion, and non-color status cues.
7. Run focused tests, then the full selected test set, typecheck, lint, and Android export.
8. Inspect the final diff and state exactly what changed, what was verified, and what remains.

## Verification commands

Run these from the repository root after each module:

```powershell
node_modules\.bin\tsx.cmd --test tests\dashboard-hero-layout.test.js tests\router-imports.test.js tests\pos-cart-summary.test.js tests\sales-surfaces.test.js tests\sale-detail.test.js tests\sale-actions.test.js src\components\dashboard\dashboard-health.test.js
npm.cmd run typecheck
npm.cmd run lint
npx.cmd expo export --platform android --output-dir C:\tmp\zyn-mobile-handoff-export
```

The current lint baseline has three pre-existing warnings in `.expo/types/router.d.ts`, `app/settings/printer.tsx`, and `src/components/ui/input.tsx`; do not turn them into errors or unrelated cleanup. A successful handoff must report the actual test count and any export limitation instead of claiming success from an unrun command.

## Guardrails and known pitfalls

- Do not import `@react-navigation/native`, `@react-navigation/core`, or other external React Navigation modules from app code under SDK 56/57. Use the compatible `expo-router` entry points.
- Do not add tests or helper files under `app/`; they become Expo Router routes and can break Metro bundling.
- Do not use `EXPO_ROUTER_DISABLE_RN_NAVIGATION_CHECK=1` as a permanent fix.
- Do not replace real hooks with mock arrays just to make a screen look complete.
- Do not remove print, share, payment, refund, barcode, customer creation, or permission flows while changing layout.
- Do not use large decorative blobs that bleed outside rounded cards; clip them and test the card bounds.
- Do not commit, reset, stash, delete, or reformat unrelated user changes without explicit permission.

## Definition of done

A module is ready for review when its requested routes have the new information architecture and visual language, all existing business actions still work, loading/empty/error/success/destructive states are handled, focused tests pass, typecheck passes, lint has no new errors, Android export has been attempted successfully or its environment blocker is documented, and the final diff contains no unrelated module redesign.
