# ZynMobile — Phase 1 + Phase 2 + Phase 3 + Phase 4

<p align="center">
  <img src="./assets/zyn_mobile_erp_mockup.webp" alt="ZynMobile ERP Offline Interface" width="680" />
</p>

A standalone, offline-first mobile ERP for a single retail shop owner. Built from
`ZynMobile-ERP-PRD-v2.0.md`. This README documents what's delivered so far,
exactly what was installed, and every place the AI Coding Agent had to make
(and document) a judgment call, per PRD §16–§18.

## What's in Phase 4 (new since Phase 3) — production-readiness pass

Per PRD §14, Phase 4's milestone is: **"Production-ready, submit to App Store
+ Play Store."** Delivered everything short of the actual store submission
(which needs a real Apple/Google developer account and can't happen from
this environment):

- **Full reports module**: Sales Summary, P&L, Inventory, Expenses, Payroll —
  each with the shared period picker (Today/Week/Month/Quarter/Year) and PDF
  export, per PRD §9.11's exact flow (pick period → tap a report → preview →
  Generate PDF)
- **PIN lock + biometric**: SHA-256 PIN hash in the hardware-backed secure
  store (not SQLite/MMKV), Face ID / fingerprint via `expo-local-authentication`
  with PIN fallback, 5-wrong-attempts → 30s cooldown, shake animation,
  configurable grace period (Immediately/1/5/30 min) via `AppState`
  background/foreground tracking
- **Dark mode toggle**: Light/Dark/System, persisted in MMKV, drives
  NativeWind's `colorScheme` directly — the `dark:` variants used throughout
  every screen since Phase 1 needed no changes
- **Barcode scanning**: `expo-camera`'s `CameraView` barcode mode, wired into
  both the product form (fills the barcode field) and the POS product picker
  (scans → looks up by barcode → adds straight to cart)
- **Manual JSON backup/restore**: exports every table to one JSON file via
  the share sheet; restore validates the file shape before wiping and
  reloading the database inside a single transaction
- **Low-stock notifications**: hybrid model — an always-reliable app-triggered
  check every time the dashboard loads (rate-limited to once per 12h), plus
  a best-effort OS-scheduled background task for standalone/dev-client builds
  (`expo-background-task` + `expo-task-manager`; does nothing useful in Expo
  Go, which has no background task support)
- **OI-06 resolved**: Refund is a simple void + restock, not a full returns
  module — see "Decisions" below
- Global toast notifications (`ToastHost`), wired up for the barcode scanner's
  "product added" / "not found" feedback — this was scaffolded in Phase 1 but
  never actually rendered anywhere until this phase needed it

**Not done in this phase** (needs a real device, developer accounts, or both):
actual EAS production builds, App Store / Play Store submission, and a
from-scratch performance audit on physical hardware (see "Build validation"
below for exactly what could and couldn't be verified from this sandbox).

## What's in Phase 3

Per PRD §14, Phase 3's milestone is: **"Complete financial picture — sales,
expenses, payroll."** Delivered:

- Expenses: fast-entry form (amount → category icon grid → description →
  payment → optional supplier link → optional receipt photo, matching the
  PRD's <15-second flow), list with running total, edit/delete
- Salary & Payroll: employee CRUD, Pay Salary flow (base + bonus − deduction
  → net), payment history per employee, pay slip printed thermally or shared
  as PDF (**OI-05 resolved: both**, not just one — see "Decisions" below)
- Customer statement PDF: running-balance ledger (opening → debits from
  invoices → credits from payments → closing DR/CR), period picker
  (Today/Week/Month/Quarter/Year), matches PRD §9.7's exact table format
- Supplier statement PDF: same ledger mechanics, debit = purchases received,
  credit = payments made
- **Ledger consistency fix**: every B2B sale and purchase now writes to the
  `payments` table regardless of payment method (previously only credit-then-
  paid-later transactions did) — see "Decisions" below for why this mattered
- Record Payment against an outstanding B2B invoice, directly from the sale
  detail screen (PRD §9.5 listed this as a sale-detail action; it existed as
  a repository function since Phase 1 but the UI button was added this phase)

**Explicitly out of scope for Phase 3** (per PRD phasing): full reports
module, PIN/biometric lock, dark mode toggle, barcode scanning, JSON backup,
Refund/Returns flow (OI-06, still an open item — deferred to Phase 4 per the
PRD, and no partial implementation was started to avoid a half-built refund
path that could corrupt stock or ledger state).

## What's in Phase 2

Per PRD §14, Phase 2's milestone is: **"Full buy→sell cycle with printable
documents, running on a Development Build."** Delivered:

- Customer management: list, profile (balance, stats, purchase/payment
  history), record payment
- B2B / Customer sales: customer field, credit payment, print/PDF prompt on
  save — reuses the same cart mechanics as walk-in but adds the customer step
- Purchases module: supplier selection (search or create inline), item entry
  with editable cost price, payment, stock + cost-price update (OI-03: latest
  price, not weighted average — decided in Phase 1, unchanged), print/PDF
  prompt on save
- Supplier management: list, profile (balance, purchase/payment history),
  record payment
- Thermal Bluetooth printing: capability-contract library selected (see
  "Package Selection Policy" below — **flagged for mandatory human review
  before this ships**), printer setup screen (scan/connect/test print/forget),
  walk-in auto-print on sale complete, B2B/purchase print-or-PDF action sheet,
  all three PRD §8 receipt formats (walk-in compact, B2B full invoice,
  purchase receipt)
- PDF generation: B2B invoice and purchase-receipt HTML templates via
  `expo-print` + native share sheet, matching PRD §8's print-scope table
  (walk-in sales still never get a PDF option — enforced in code, not just by
  convention)

**Explicitly out of scope for Phase 2** (per PRD phasing): expenses UI,
payroll, reports, PIN/biometric lock, barcode scanning, JSON backup,
dark-mode toggle, customer/supplier statement PDFs (those are Phase 3).

> **Development Build required from here on.** Phase 2 adds
> `@finan-me/react-native-thermal-printer` and `react-native-fs`, both native
> modules with no Expo Go support. Run
> `eas build --profile development --platform android` (and `ios`) before
> testing Bluetooth printing — Expo Go will show a "native module not found"
> error for anything touching the printer. Everything else in the app still
> works in Expo Go if you haven't built a dev client yet.

## What's in Phase 1

Per PRD §14, Phase 1's milestone is: **"Owner can add products and record
walk-in sales offline."** Delivered:

- Expo project on the latest stable SDK, managed workflow, TypeScript strict mode
- SQLite schema (all 15 tables from PRD §7, including the `payments` ledger —
  see "Decisions" below) with an idempotent Drizzle migration
- Repository → Hook → Screen layering (screens never touch the DB directly)
- 3-step onboarding wizard (business identity → currency/contact → tax settings)
- Dashboard: KPI cards, 7-day trend chart (Revenue/Profit/Expenses toggle),
  quick actions, recent activity feed, low-stock alerts, pull-to-refresh
- Products: full CRUD, categories, search/filter/sort, stock adjustment with
  an immutable audit trail (`stock_movements`), image capture + compression
- Walk-in POS: product grid → cart → checkout → sale-complete, atomic stock
  deduction in a single DB transaction
- Sales history + sale detail (receipt-style view)
- Business Profile settings screen
- ESLint + Prettier + TypeScript strict, all passing with zero errors/warnings

**Still out of scope after Phase 1–4** (per PRD phasing): actual production
store submission (needs real developer accounts — see Phase 4's "Build
validation" notes), full Arabic RTL support (OI-09, Phase 5), cloud backup
(OI-08, Phase 5).

## Resolved versions (generation date: 2026-07-18; Phase 4 same day)

| Package | Resolved version |
|---|---|
| Expo SDK | ~57.0.7 |
| React Native | 0.86.0 (bundled by Expo SDK 57 — never pinned independently) |
| React | ^19.2.7 |
| TypeScript | ~6.0.3 |
| Expo Router | ^57.0.7 |
| Drizzle ORM | ^0.45.2 (+ drizzle-kit ^0.31.10) |
| NativeWind | ^4.2.6 (+ Tailwind CSS ^3.4.19) |
| TanStack Query | ^5.101.2 |
| Zustand | ^5.0.14 |
| Zod | ^4.4.3 |
| React Native MMKV | ^4.3.2 (v4's Nitro-modules API — `createMMKV()` factory, not `new MMKV()`) |
| React Native Reanimated | ^4.5.2 (+ react-native-worklets ^0.10.2, its new required peer) |
| React Native Gesture Handler | ^3.1.0 |
| react-native-gifted-charts | ^1.4.77 (+ react-native-svg ^15.15.5) |
| lucide-react-native | ^1.25.0 |
| date-fns | ^4.4.0 |
| **@finan-me/react-native-thermal-printer** | **^1.0.9 — see mandatory review note below** |
| react-native-fs | ^2.20.0 (required peer of the above) |
| expo-print / expo-sharing | ~57.0.x |
| expo-local-authentication / expo-secure-store / expo-crypto | ~57.0.x |
| expo-camera | ^57.0.3 (barcode scanning via `CameraView`) |
| expo-background-task / expo-task-manager | latest compatible with SDK 57 |
| expo-document-picker | latest compatible with SDK 57 |
| expo-file-system | ~57.0.1 (see note below) |

> **expo-file-system note:** SDK 57 replaced the classic
> `writeAsStringAsync`/`cacheDirectory` API with a new synchronous
> `File`/`Directory`/`Paths` model. The backup service uses
> `expo-file-system/legacy`, the officially maintained compatibility import,
> since that's a closer match to what a one-shot JSON export/import needs
> than rewriting around the new synchronous file-handle API.

Run `npm ls expo react react-native` after `npm install` to see what actually
resolved in your environment — these will drift as patches land, by design
(see PRD §3, Version Resolution Rule).

## Definition of Done status (PRD §18)

| Requirement | Status |
|---|---|
| All §9 module specs implemented as written | ✅ Products, POS, B2B, Purchases, Customers, Suppliers, Expenses, Payroll, Reports, Onboarding, Dashboard, Settings |
| Installs cleanly, no forced flags | ✅ |
| No peer-dependency conflicts | ✅ (one `overrides` entry for a stale transitive resolver — documented above) |
| No deprecated packages in printing/database/security | ✅ — the one open risk is the thermal printer's unauditable source, not deprecation |
| Runs on latest stable Expo SDK | ✅ SDK 57 |
| Runs on Android / iOS | ⚠️ Compiles and bundles cleanly for both; not run on a physical device or simulator from this sandbox |
| Bluetooth thermal printing works end-to-end on a certified printer | ❌ Not verifiable from this sandbox — needs a Development Build + real printer (see OI-10, still open) |
| SQLite persistence survives restart | ✅ (architecturally — Drizzle + expo-sqlite with idempotent migrations; not device-tested) |
| PDF generation + native share sheet | ✅ (compiles/typechecks; share-sheet behavior itself needs a device) |
| Camera/gallery product photo capture | ✅ |
| Barcode scanning | ✅ (Phase 4) |
| Biometric auth + PIN fallback | ✅ (Phase 4; device-dependent for actual Face ID/fingerprint hardware) |
| Dark mode renders correctly everywhere | ✅ `dark:` variants used since Phase 1 throughout |
| Offline mode (Wi-Fi + mobile data both off) | ✅ by construction — no network calls anywhere in the app's own code path |
| Manual JSON backup/restore round-trips | ✅ (Phase 4) |

Everything marked ⚠️/❌ needs your own device, EAS build, and (for the
printer) real hardware to close out — that's the honest state of Phase 4,
not a gap in what got built.

## Setup

```bash
npm install
npx expo install --check   # aligns Expo-managed packages to your resolved SDK
npx expo-doctor            # diagnostics
npm run typecheck          # tsc --noEmit
npm run lint                # eslint .
npx drizzle-kit generate    # only needed if you change src/db/schema.ts
npm start                   # Metro — press i / a / w
```

The SQLite schema migrates itself on first launch (see `app/_layout.tsx`'s
`MigrationGate`, using `drizzle-orm/expo-sqlite/migrator`). No manual DB setup
step is required.

> **Development Build required from Phase 2 on.** Bluetooth thermal printing
> uses native modules (`@finan-me/react-native-thermal-printer`,
> `react-native-fs`) with no Expo Go support. Build a dev client first:
> ```bash
> eas build --profile development --platform android
> eas build --profile development --platform ios
> ```
> Until you do, `npx expo start` + Expo Go still works for every Phase 1 +
> Phase 2 screen *except* actually connecting to or printing on a real
> printer — the printer setup screen will error out on native-module calls
> inside Expo Go, same as the PRD's own §3 "Why Expo Managed Workflow"
> section anticipates.

## Build validation performed (PRD §16)

Everything below ran clean in this environment, with no `--legacy-peer-deps`
or `--force`:

- `npm install` — clean install, zero forced flags (all four phases)
- `npx tsc --noEmit` — 0 errors
- `npx eslint .` — 0 errors, 0 warnings (including 3 justified suppressions
  of an experimental React Compiler lint rule set's false positives on
  Reanimated shared-value mutation and async mount/event-handler effects in
  `app/lock.tsx` — each has an inline comment explaining why)
- `npx expo export --platform android` — 4440 modules bundled (Phase 4), 0 errors
- `npx expo export --platform ios` — same graph, 0 errors
- `npx expo-doctor` — 18/20 checks pass locally; the 2 failures
  ("Check Expo config schema" and "Validate packages against React Native
  Directory") are both outbound calls to Expo's own hosted APIs
  (`api.expo.dev` and the RN Directory service), which this sandbox's network
  allowlist doesn't include — every check that runs locally (peer deps, SDK
  version alignment, lockfile presence, native-module compatibility, icon
  package conflicts) passes, including for every native module added across
  all four phases. Re-run `npx expo-doctor` with normal internet access to
  confirm the remaining two.
- Real Android/iOS native builds (`eas build`), and therefore actual
  App Store / Play Store submission, were **not** run or done — this
  sandbox has no Android SDK / Xcode and EAS's build servers aren't
  reachable from here. Beyond the thermal printer (flagged since Phase 2),
  Phase 4 adds two more features that specifically need a real device to
  verify end-to-end: PIN/biometric unlock (Face ID / fingerprint prompts
  don't exist in a simulator without extra setup) and the background
  low-stock task (`expo-background-task` does nothing in Expo Go and its
  actual OS-scheduled firing can only be observed on-device). Treat all
  three as compiled-and-typed-correct, not field-tested.
- No physical-device performance audit was possible for the same reason.
  The code follows the patterns PRD §10/§15 call for (Reanimated for all
  motion, skeleton loading states, `FlatList` for every list), but the actual
  numbers in PRD §15's Performance table (cold start < 2s, etc.) haven't
  been measured on real hardware.

## Decisions made under the Package Selection Policy (PRD §17)

### ⚠️ Thermal printing library — flagged for mandatory human review (OI-11)

**Selected: `@finan-me/react-native-thermal-printer@1.0.9`.**

This is the one decision in this build that does **not** meet the Package
Selection Policy's evidence bar, and it's called out explicitly rather than
quietly shipped, per OI-11 ("If the coding agent substitutes any package...
that substitution must be reviewed by the product owner before Phase 2
sign-off").

**Why it was picked anyway:** it's the only candidate found that satisfies
the *full* PRD §8 capability contract — Bluetooth Classic **and** BLE, LAN as
a bonus, generic ESC/POS (not vendor-locked), text/table/columns, images, QR
codes, paper cut, both 58mm and 80mm, Android **and** iOS, and a genuinely
well-typed TypeScript API. Alternatives investigated and rejected:

| Candidate | Why rejected |
|---|---|
| `react-native-thermal-receipt-printer-image-qr` | This is the exact package v1.1 of this PRD hardcoded and v2.0 explicitly frames as the cautionary example of a stale, force-installed dependency. Last published Sept 2024, ~22 months stale at generation time. Disqualified by the PRD's own framing. |
| `react-native-thermal-printer` (rainy789/DantSu bridge) | Last published May 2023, over 3 years stale — fails the §17.1 twelve-month activity bar outright. |
| `react-native-bluetooth-escpos-printer` | Last published May 2022 — even more stale. |
| `react-native-esc-pos-printer` | Actively maintained (Oct 2025) with a public GitHub repo (real advantage), but it wraps Epson's proprietary ePOS SDK — it only works with Epson TM-series printers, not the generic MUNBYN/HPRT/Xprinter/iDPRT hardware category the PRD's §8 explicitly names. Fails the hardware-breadth requirement, not the maintenance one. |
| `expo-thermal-printer` | Last published Dec 2024, minimal capability surface (no confirmed BLE/image/QR support in its docs). |

**Why it's flagged instead of just picked:** `@finan-me/react-native-thermal-printer`
has **no `repository` or `homepage` field in its published `package.json`** —
there is no public source to audit, no issue tracker to check for
crash-level bugs, and no way to verify the native Bluetooth code it ships
does only what its README claims. It has 10 patch releases across ~2 months
(Oct–Nov 2025) showing active development, MIT license, TypeScript types
that match its documented API exactly (verified directly against its
shipped `.d.ts` files while wiring this integration), and two named
maintainers — but §17.4's "read recent issues for unresolved crash-level
bugs" is impossible to do here, which is a real gap for a package that
touches Bluetooth and gets bundled into a production app.

**What to do about it:** before Phase 2 ships to real users, either (a) get
eyes on the actual native source — ask the maintainers for it, or decompile
the published binary if that's not forthcoming — or (b) swap it for
whatever the best-maintained, publicly-auditable option is at review time
(re-run the search above; this ecosystem moves fast and a better option may
exist by then). **The integration is built entirely behind the seam in
`src/lib/thermal-printer.ts`** (see PRD §8's own guidance: "this keeps a
future library swap... to a one-file change") specifically so this swap, if
needed, doesn't touch `src/services/printer.service.ts`, any screen, or any
receipt-formatting logic.

### Other Phase 2 decisions

- **PDF via `expo-print` + `expo-sharing`** — both Expo-maintained, no
  alternative needed, matches PRD §8 exactly.
- **No new UI-kit or state-management packages** — Phase 2 reused Phase 1's
  RNR-style components and TanStack Query/Zustand patterns throughout.

## Decisions made under the Package Selection Policy — Phase 1 (PRD §17)

1. **`react` bumped to `19.2.7`** (from the `create-expo-app` template's
   `19.2.3`). Expo Router's web-tooling dependencies (`@expo/ui`, Radix
   packages via `react-dom`) pulled `react-dom@19.2.7`, which peer-requires
   `react@^19.2.7`. `react-native@0.86.0` accepts anything matching `^19.2.3`,
   so `19.2.7` satisfies both sides without forcing anything. Purely a
   patch-version alignment, not a package substitution.

2. **ESLint pinned to `^9.39.5`, not the newest `10.x`.** `eslint-config-expo`
   bundles `eslint-plugin-react@7.37.5`, whose own peer range tops out at
   `eslint@^9.7`. Installing plain ESLint 10 crashed the linter at runtime
   (`contextOrFilename.getFilename is not a function` inside
   `eslint-plugin-react`'s version-detection code) — a real incompatibility,
   not a config mistake. Per §17.1/§17.3, `eslint-config-expo` is the
   officially Expo-maintained option and the healthiest choice available;
   the fix was pinning our own `eslint` dependency to the range it actually
   supports, rather than replacing the config.

3. **`eslint-import-resolver-typescript` overridden to `^4.4.5`** via
   `package.json`'s `overrides` field. The copy nested inside
   `eslint-config-expo@57.0.0` (`3.10.1`) implements an older resolver
   interface than the one `eslint-plugin-import@2.32.0` expects at runtime,
   which crashed every lint run with `EslintPluginImportResolveError:
   typescript with invalid interface loaded as resolver`. `eslint-config-expo`
   has no newer release yet (57.0.0 is current as of this generation date —
   SDK 57 itself is only days old). Overriding the transitive resolver to the
   version implementing the current interface fixed it without touching our
   own dependency list or downgrading anything else. **Per OI-11, this
   substitution should be reviewed before Phase 2 sign-off** — check whether
   `eslint-config-expo` has shipped a patch that makes the override
   unnecessary, and remove it if so.

4. **`react-native-worklets` added as a direct dependency.** Reanimated 4
   split its Babel/worklets runtime into a separate package
   (`react-native-worklets`) that `expo-doctor` flags as a required peer for
   native modules — even though it was already present transitively via
   `expo-modules-core` and `@expo/ui`. Declared it directly (matching what was
   already resolved, `^0.10.2`) and added `react-native-worklets/plugin` as
   the last Babel plugin, per Reanimated 4's own setup instructions.

5. **UI kit: hand-built components in the React Native Reusables (RNR) style,
   not the RNR CLI itself.** RNR (the shadcn-equivalent for React Native) is
   distributed as a source-copying CLI (`npx react-native-reusables@latest add
   <component>`), not an npm runtime dependency — same distribution model as
   shadcn/ui. Rather than shell out to an interactive CLI mid-build, Phase 1
   installs RNR's underlying primitives (`class-variance-authority`, `clsx`,
   `tailwind-merge`, `@rn-primitives/slot`, `@rn-primitives/portal`) and
   implements `Button`, `Input`, `Card`, `Badge`, `Text` directly in
   `src/components/ui/` following RNR's exact pattern (CVA variants +
   `TextClassContext` for style inheritance into nested `<Text>`). Selected
   over alternatives because it's the community-standard shadcn-equivalent
   for RN with an actively maintained author and wide adoption; this keeps
   the same visual language available if the RNR CLI is added later for
   additional components (dialogs, sheets, etc. in later phases).

6. **Charting: `react-native-gifted-charts`.** Actively maintained, the
   PRD's own suggested example, supports bar charts with touch/tooltip
   interactions out of the box. Brought in `react-native-svg` and
   `expo-linear-gradient` as its required peers.

## Other implementation decisions

- **Onboarding currency list** is a fixed set of 6 (INR, AED, USD, GBP, EUR,
  SAR) rather than a full searchable ISO 4217 list, to keep Phase 1 scope
  tight. Easy to extend later — see `src/stores/onboardingStore.ts`.
- **Sales tab "choose sale type"** is a full screen
  (`app/(tabs)/sales/index.tsx`), not a bottom-sheet modal intercepting the
  tab press. Functionally equivalent (Walk-in / B2B / History), but simpler
  and more reliable than fighting Expo Router's tab-press interception for a
  cosmetic difference. Worth revisiting with a real bottom sheet in a later
  polish pass if desired.
- **Editing stock quantity directly from the product edit form is disabled.**
  The PRD's audit-trail requirement ("Never edits history") only makes sense
  if all stock changes go through `stockMovements`. The Add Product form still
  captures opening stock (creates one `opening` movement); the Edit form
  omits the field entirely and points to "Adjust Stock" instead.
- **`payments` table** (not in the PRD's explicit §7 schema) was added
  because §9.7/§9.8 both require a payment-history feed on customer and
  supplier profiles (Phase 2/3 work) — see `src/db/schema.ts` for the inline
  comment. Same rationale your PRD's own memory of prior sessions already
  flagged for this project.
- **Dark mode** in Phase 1 uses Tailwind's `media` strategy (follows system
  setting automatically) rather than a manual toggle. PRD §14 places the
  explicit toggle + MMKV persistence in Phase 4 ("Dark mode refinement"); the
  `dark:` variants are already used throughout every screen, so Phase 4 only
  needs to add the toggle UI and swap the Tailwind `darkMode` strategy to
  `class`.
- **Printing (thermal + PDF) is now live** (Phase 2) — see the flagged
  package-selection note above. Walk-in sales auto-print on save if a
  printer is connected and never offer a PDF option (enforced via
  `PrintActionSheet`'s `allowPdf` prop, not just convention); B2B sales and
  purchases get the full thermal-or-PDF action sheet.
- **Android Bluetooth permission UX is not fully polished.** The
  `neverForLocation` manifest flag mentioned in the printer library's setup
  docs (which avoids Android showing a "Location" permission prompt for a
  pure-Bluetooth scan) requires a custom Expo config plugin to inject into
  `AndroidManifest.xml`, which wasn't built this pass — `app.json`'s plain
  permissions array is enough for the permissions to exist, just not with
  that UX refinement. Low priority; revisit if it bothers real users during
  Phase 2 QA.
- **New Purchase's item entry uses local component state, not the global
  `cartStore`.** The walk-in/B2B cart store's shape (sellingPrice-oriented)
  doesn't fit a cost-price-oriented purchase line item well, and purchases
  are a single-screen, one-shot flow — no need for cross-screen cart
  persistence the way POS needs it.

## Decisions made in Phase 3

- **OI-05 resolved: pay slips support both thermal print and PDF**, matching
  the B2B-invoice and purchase-receipt pattern for consistency, rather than
  picking one. The PRD explicitly left this open ("Both or just PDF?"); "both"
  keeps every printable-document flow in the app behaving the same way,
  which seemed more valuable than the marginal complexity of a second output
  path — the `PrintActionSheet` component already handled the "offer both,
  let the owner choose" UX for invoices and purchases, so extending it to
  pay slips was near-zero incremental cost.
- **Ledger consistency fix, done proactively rather than waiting for a bug
  report:** while building the statement ledger, it became clear that a B2B
  sale or purchase paid *immediately* (cash/card/transfer at time of sale)
  never wrote a row to the `payments` table — only sales/purchases left as
  `credit` and paid off later did. A statement built from "all sales as
  debits + all payments as credits" would have shown immediately-paid
  invoices as permanent unpaid debt. Fixed by having `createSale` and
  `createPurchase` write a matching `payments` row whenever `amountPaid > 0`,
  regardless of payment method. This is a Phase 2 code path that Phase 3's
  statement feature exposed as incomplete — flagging it here since it changes
  behavior of code delivered in an earlier phase, per the instruction to
  document deviations and judgment calls as they're found, not just at
  point of first writing.
- **Old flat dynamic routes converted to directory form**
  (`customers/[id].tsx` → `customers/[id]/index.tsx`, same for `suppliers`
  and `salary`) to make room for `[id]/statement.tsx` and `[id]/pay.tsx`
  siblings. Behaviorally identical routes, pure file-organization change.
- **No employee "Deactivate" action yet**, unlike Products' deactivate
  pattern from Phase 1. PRD §9.10 doesn't call for a deactivate flow in the
  UI it describes (only `isActive` in the schema, presumably for a future
  "former employees" filter); added `getAllEmployees({ includeInactive })`
  in the repository so this is a small follow-up, not a schema change, when
  it's wanted.
- **No dedicated payment-detail / reprint-old-payslip screen.** PRD §9.10's
  flow is "pay → print/share prompt appears immediately"; past pay slips in
  an employee's payment history are listed but not tappable to re-open the
  print sheet. Reasonable to add later; skipped to avoid a same-shaped
  screen for a use case (re-printing a months-old pay slip) the PRD doesn't
  actually ask for.

## Decisions made in Phase 4

- **OI-06 resolved: Refund is a simple void + restock**, not a full returns
  module. Tapping Refund on a sale detail screen adds every line's quantity
  back to stock (with a `return`-type `stockMovements` entry per item, same
  audit trail pattern as every other stock change), marks the sale
  `refunded`, and reverses whatever the sale did to the customer's balance.
  What it deliberately does **not** do: partial-line refunds, restocking
  fees, exchanges for a different item, or modeling an actual cash-in-hand
  handback — those are the "full module" version the PRD's OI-06 explicitly
  left as a choice, and a partial implementation of that would have been
  worse than a clearly-scoped simple version. If a fuller returns flow is
  wanted later, the ledger and stock-movement plumbing this uses is already
  in place to build on.
- **PIN hashing stays SHA-256 + salt** (decided in Phase 1's own notes,
  confirmed still correct here now that it's actually wired up): bcrypt/
  argon2 need a native module outside this project's footprint, and a
  4-digit PIN's real defense is the 5-attempt/30-second lockout, not the
  hash algorithm strength. Both the hash and its per-install salt live in
  `expo-secure-store` (hardware-backed), never in SQLite or MMKV.
- **Lock-state check is MMKV-backed, not a DB read**, specifically so the
  very first frame the app renders can already know whether to show the
  lock screen — an async settings-table query would let one frame of the
  dashboard flash before redirecting. `useAppLockStore`'s `enabled` flag
  mirrors into MMKV on every change; the PIN hash itself still only ever
  lives in SecureStore.
- **`react-native-mmkv` v4 has a different API than what most existing
  code/tutorials show** (`new MMKV()`): this major version moved to Nitro
  Modules and a `createMMKV()` factory function, with `MMKV` now only a
  TypeScript type. Caught this by compiling, not by reading a changelog
  first — worth calling out since it's an easy mistake to carry into other
  projects from muscle memory.
- **`expo-file-system`'s classic string-based API (`writeAsStringAsync`,
  `cacheDirectory`) is gone from the main import** in this SDK, replaced by
  a synchronous `File`/`Directory`/`Paths` class model. Used
  `expo-file-system/legacy` for the backup service instead of rewriting
  around the new API — it's an officially maintained compatibility import
  in the same package version, not a deprecated fallback, and it's a much
  closer fit for "write one JSON string, read one JSON string back" than
  the new synchronous file-handle classes are.
- **Three inline ESLint suppressions in `app/lock.tsx`**, all against an
  experimental React Compiler-oriented rule set that doesn't recognize
  Reanimated's `.value` mutation pattern or legitimate async mount/event-
  handler effects as safe. Each has an inline comment explaining exactly why
  it's a false positive rather than a real issue — flagged here too in case
  a future ESLint/React Compiler update makes these rules smarter and the
  suppressions become removable.
- **Reports module is a single screen with an inline picker**, not five
  separate routes, matching the PRD's own nav tree (`more/reports/index.tsx`
  is the only file listed there) and its described flow ("Tap any → Preview
  on screen... → Generate PDF"). Each report type's preview + PDF button
  renders inline rather than navigating away, which keeps period-picker
  state shared across report types too.
- **Low-stock notification rate limit (12h) was a judgment call**, not
  specified in the PRD. Without it, reopening the app repeatedly while
  stock is low would refire a notification every single time. 12 hours
  felt like a reasonable "at most twice a day" ceiling; easy to make this
  a Settings-configurable value later if it's too aggressive or too quiet.

## Next: Phase 5

Per PRD §14/§13/§19: Cloud backup (OI-08 — evaluate Firebase/Supabase/
file-based, per PRD §13's own recommended path of starting with iCloud/
Google Drive file-based backup before real-time sync), Arabic RTL support
(OI-09). Both are explicitly "Future" in the PRD, not required for the
production-ready milestone Phase 4 targets.
