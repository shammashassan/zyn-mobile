# Zyn Mobile — Offline-First ERP Platform
### Product Requirements Document — v2 (Agent-Executable)

> **For coding agents:** This document is the source of truth. Follow phase order in §5 exactly. Do not skip ahead to a later phase. Do not introduce technologies not listed in §2. Before writing code for any phase, re-read §3 (Non-Negotiables) and the "Definition of Done" checklist for that phase — a phase is not complete until every item in its checklist is true.

---

## 1. Product Vision

Zyn Mobile is an offline-first mobile ERP for small and medium businesses, built on a strict separation of concerns:

| Layer | Owns | Stored In |
|---|---|---|
| Business data | Products, sales, inventory, customers, invoices, accounting | **SQLite, on-device only** |
| Vendor/licensing data | Accounts, devices, licenses, payments, audit logs | **MongoDB Atlas** |
| Backup | Encrypted copy of the SQLite database | **Customer's own Google Drive** |

The product promise: *"Your business data stays on your device."* MongoDB never contains a customer's ERP records. This is a core differentiator, not an implementation detail — treat it as a hard constraint on every phase below.

---

## 2. Technology Stack (fixed — do not substitute)

| Component | Technology |
|---|---|
| Mobile app | Expo / React Native |
| Local database | `expo-sqlite` |
| Secure local storage | `expo-secure-store` |
| Local encryption | `expo-crypto` (AES-256-GCM; see §21) |
| Device identity | `expo-application` (`androidId` / `iosIdentifierForVendor`) + a generated UUID persisted in SecureStore as fallback |
| Cloud backup destination | Google Drive (Drive API, `appDataFolder` scope — see §19) |
| Vendor backend | Next.js (API routes or Route Handlers) + TypeScript |
| Vendor database | MongoDB Atlas via Mongoose |
| Admin auth | Better Auth (reuse existing project setup if present — do not introduce a second auth system) |
| Admin UI | Tailwind CSS + shadcn/ui |
| Backend↔Mobile transport | HTTPS/JSON REST |

Do not introduce ORMs, state managers, or UI kits beyond what's listed here without an explicit product decision.

---

## 3. Non-Negotiable Architecture Principles

These override any phase-specific instruction if they ever conflict.

1. **Customer ERP data never leaves the device** except as an *encrypted* backup blob the customer controls. No plaintext export to any Zyn-owned server, ever.
2. **MongoDB collections are vendor-only.** Never create a MongoDB collection for products, transactions, invoices, inventory, ERP customers, purchases, or accounting. See §31 for the exhaustive allow-list.
3. **Offline-first is load-bearing.** Loss of internet must never immediately disable the ERP. Only activation, periodic license re-validation, and Drive backup/restore require connectivity.
4. **Backup ≠ sync.** Do not merge, diff, or reconcile multiple SQLite databases. One device, one database, one backup target at a time until Phase 13.
5. **No plain `AsyncStorage` for secrets.** Auth tokens, device authorization state, encryption keys/recovery material → `expo-secure-store` only.
6. **All backend traffic is HTTPS; all authorization is enforced server-side**, never trusted from client-sent flags.
7. **Existing functionality is not broken.** Export/import and the current SQLite schema must keep working through every phase unless a phase explicitly supersedes them (Phase 6 supersedes the raw export/import format).

---

## 4. Architecture Diagram

```
                         ZYN ADMIN WEB (Next.js)
                                  |
                                  | HTTPS API (Better Auth session)
                                  v
                        +-------------------+
                        |    ZYN BACKEND    |
                        |  Auth / Licensing |
                        |  Devices / Admin  |
                        +---------+---------+
                                  |
                                  v
                        +-------------------+
                        |  MongoDB Atlas    |
                        |  Vendor data only |
                        +-------------------+


                          CUSTOMER DEVICE
        +-----------------------------------------------+
        |                 ZYN MOBILE (Expo)              |
        |                                                 |
        |   expo-sqlite  ---> Customer ERP data           |
        |        |                                        |
        |        v                                        |
        |   Backup/Restore Engine (AES-256-GCM)            |
        |        |                                        |
        |        v                                        |
        |   Encrypted .zynbackup                          |
        +----------------------+--------------------------+
                                |
                                v
                     +-----------------------+
                     | Customer's Google Drive |
                     |  appDataFolder (hidden) |
                     +-----------------------+
```

**MongoDB** knows *who* can use Zyn. **SQLite** knows *what* the business contains. **Google Drive** protects the SQLite data. No component crosses that line.

---

## 5. Development Phases (strict order)

| Phase | Name |
|---|---|
| 1 | Admin foundation (auth + dashboard shell) |
| 2 | Customer management |
| 3 | Device + license management |
| 4 | Mobile activation + server-side license validation |
| 5 | Payments + subscriptions |
| 6 | Robust local backup format (`.zynbackup`) |
| 7 | Google Drive manual backup |
| 8 | Google Drive restore |
| 9 | Automatic backup |
| 10 | Backup history + retention |
| 11 | App version management |
| 12 | Advanced admin / support features |
| 13 | *(future, out of scope)* Multi-device synchronization |

Do not begin Phase 7 before Phase 6's Definition of Done is fully met. Do not begin Phase 4 before Phase 3's device/license models exist.

---

## 6. Data Models

All models use TypeScript interfaces + Mongoose schemas with the exact types below. `_id` is a MongoDB ObjectId in every model unless noted.

### 6.1 Customer

```ts
interface Customer {
  _id: ObjectId;
  name: string;
  businessName: string;
  phone: string;
  email: string;
  address?: string;
  notes?: string;
  status: "active" | "inactive" | "suspended";
  createdAt: Date;
  updatedAt: Date;
}
```

### 6.2 License

```ts
interface License {
  _id: ObjectId;
  customerId: ObjectId;       // ref: Customer
  type: "permanent" | "annual" | "trial";
  status: "pending" | "active" | "expired" | "suspended" | "revoked";
  deviceId: ObjectId | null;  // ref: Device, null until activated
  activatedAt: Date | null;
  expiresAt: Date | null;     // null for "permanent" type; required otherwise
  lastValidatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
```
Validation rule: reject writes where `type === "permanent"` and `expiresAt !== null`, or `type !== "permanent"` and `expiresAt === null`.

### 6.3 Device

```ts
interface Device {
  _id: ObjectId;
  customerId: ObjectId;       // ref: Customer
  deviceId: string;           // stable client-generated identifier, see §11.1
  platform: "ios" | "android";
  deviceModel: string;
  appVersion: string;         // semver
  firstActivatedAt: Date;
  lastSeenAt: Date;
  lastValidatedAt: Date;
  status: "active" | "deactivated" | "revoked";
  createdAt: Date;
  updatedAt: Date;
}
```

### 6.4 Payment

```ts
interface Payment {
  _id: ObjectId;
  customerId: ObjectId;
  licenseId: ObjectId;
  amount: number;             // store as integer minor units (paise), not float
  currency: string;           // ISO 4217, e.g. "INR"
  paymentMethod: "cash" | "bank_transfer" | "upi" | "card" | "other";
  paymentDate: Date;
  reference?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### 6.5 ActivationLog / AdminAuditLog

```ts
interface ActivationLog {
  _id: ObjectId;
  customerId: ObjectId;
  deviceId: ObjectId;
  event: "activation_requested" | "activation_approved" | "activation_denied" | "revalidation";
  result: "success" | "failure";
  reason?: string;
  createdAt: Date;
}

interface AdminAuditLog {
  _id: ObjectId;
  adminId: ObjectId;
  action: string;              // e.g. "license.suspend", "customer.update"
  targetType: "customer" | "device" | "license" | "payment";
  targetId: ObjectId;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  createdAt: Date;
}
```

---

## 7. Phase 1 — Admin Foundation

**Scope:** Admin auth (Better Auth), protected `/dashboard` routes, dashboard overview.

**Dashboard overview must display:** total customers, active/expiring/expired/suspended/revoked license counts, total devices, recent payments, recent activations, recent activity.

**Definition of Done:**
- [ ] Admin can log in, log out, reset password.
- [ ] All `/dashboard/*` routes reject unauthenticated requests server-side (not just client redirect).
- [ ] Dashboard renders all required counts from live MongoDB data, not mocked.
- [ ] Session handling matches existing Better Auth conventions if the project already uses it.

---

## 8. Phase 2 — Customer Management

CRUD + search/filter/sort on `Customer`. Customer detail view has tabs: Overview, License, Devices, Payments, Activation History, Activity.

**Definition of Done:**
- [ ] Full CRUD with server-side input validation (reject malformed email/phone).
- [ ] Search and filter work against indexed fields (`name`, `businessName`, `status`).
- [ ] Deactivating a customer does not delete their records.

---

## 9. Phase 3 — License + Device Management

Admin can create/activate/suspend/revoke/renew a license, change expiration/type, and view activation history and the associated device. Admin can view/deactivate/reassign a device and revoke its authorization.

**Definition of Done:**
- [ ] License state transitions are enforced server-side (e.g., cannot "activate" an already-revoked license).
- [ ] Every state change writes an `AdminAuditLog` entry with before/after values.
- [ ] Device reassignment correctly nulls the old device's `status` to `revoked`.

---

## 10. Phase 4 — Mobile Activation + Server-Side Validation

### 10.1 Device Identity
Generate a stable device ID once, on first launch: prefer platform identifier (`androidId` / `iosIdentifierForVendor`) via `expo-application`; if unavailable, generate a UUID v4 and persist it in `expo-secure-store` under a fixed key so it survives app restarts (not reinstalls — that's expected).

### 10.2 Activation Flow
```
Install → Activation screen → customer enters activation code
  → POST /api/v1/mobile/activate → backend verifies + registers device
  → license becomes "active" → secure local authorization stored
  → ERP becomes available
```
Use a short admin-issued activation code (not the old permanent license key) as the initial mechanism; QR/OTP can be added later without changing the backend contract.

### 10.3 Validation Endpoint Contract

```
POST /api/v1/mobile/validate
Headers: Authorization: Bearer <device token>
Body: { deviceId: string }

200 OK
{ "status": "ACTIVE" | "EXPIRED" | "SUSPENDED" | "REVOKED", "validatedAt": ISO8601, "expiresAt": ISO8601 | null }

401 — invalid/unregistered device token
429 — rate limited
```

### 10.4 Offline Behavior (explicit — this was ambiguous in v1)
- On every successful `200 ACTIVE` response, store `{ lastValidatedAt, expiresAt }` in SecureStore.
- **Offline grace period: 30 days from `lastValidatedAt`**, configurable via a backend-controlled feature flag (see §26), not hardcoded.
- While offline and within the grace period: app functions normally.
- While offline and *past* the grace period: app enters read-only mode (no new records) until it can revalidate. Do not delete or lock access to existing data.
- **Revocation while offline:** a server-side revocation takes effect only on the device's *next successful validation call* — there is no push-based kill switch in V1. This is a deliberate trade-off for offline-first; document it for the customer-facing terms if relevant.

**Definition of Done:**
- [ ] Device ID generation is stable across app restarts, verified by test.
- [ ] Activation writes a `Device` + updates `License.status` + writes an `ActivationLog` entry atomically (use a Mongo transaction or equivalent rollback).
- [ ] App correctly enters read-only mode after grace period expiry in an offline test scenario.
- [ ] Rate limiting is applied to `/activate` and `/validate` (see §32).

---

## 11. Phase 5 — Payments + Subscriptions

Admin can record/edit payments, view/search/filter payment history, renew a license and extend its expiration from a payment record.

**Definition of Done:**
- [ ] Recording a payment against an annual/trial license offers to extend `expiresAt` accordingly (admin confirms the new date, not auto-silent).
- [ ] Amounts are stored as integer minor units; UI formats for display only.

---

## 12. Phase 6 — Robust Local Backup Format (`.zynbackup`)

### 12.1 Format
```
.zynbackup (binary container)
├── header (magic bytes + formatVersion, uint8)
├── metadata (JSON, see below)
├── encrypted database blob (AES-256-GCM ciphertext)
├── auth tag
└── checksum (SHA-256 of the full pre-encryption payload)
```

```json
{
  "formatVersion": 1,
  "appVersion": "1.4.0",
  "databaseVersion": 12,
  "createdAt": "2026-08-09T10:00:00Z",
  "businessName": "Example Store",
  "checksum": "sha256:..."
}
```

### 12.2 Backup Creation Sequence
1. Run SQLite `PRAGMA integrity_check`.
2. Verify required tables/schema version are present.
3. Serialize DB file, compute SHA-256 checksum.
4. Encrypt with AES-256-GCM (see §21 for key handling).
5. Write metadata + ciphertext + tag + checksum into the `.zynbackup` container.
6. Any failure at any step → abort, do not write a partial file, surface a specific error message (not a generic failure toast).

### 12.3 Restore Sequence
1. Validate container format + `formatVersion`.
2. Decrypt; verify auth tag.
3. Verify checksum against decrypted payload.
4. Check `databaseVersion` compatibility (define a migration table if the local schema has moved forward).
5. **Create a safety backup of the current on-device database before touching it.**
6. Replace database, run integrity check.
7. Reinitialize app state.
8. On any failure at steps 5–7: restore the safety backup automatically, surface the error, never leave the app pointing at a corrupted or half-written database.

**Definition of Done:**
- [ ] A corrupted `.zynbackup` file is rejected before any write to the live database.
- [ ] A simulated failure mid-restore (kill process after step 6) leaves the app on the pre-restore database on next launch.
- [ ] Existing export/import UI still works, now backed by the new format (or clearly versioned as legacy — document which).

---

## 13. Phase 7 — Google Drive Manual Backup

Use Drive's `appDataFolder` scope so backups are invisible in the customer's normal Drive UI and not editable outside the app.

```
Settings → Backup & Restore → Connect Google Drive → OAuth → Backup Now
  → run §12.2 sequence → upload to appDataFolder → show success + size + timestamp
```

Display: last backup date, size, status, Drive connection status.

**Definition of Done:**
- [ ] OAuth token is stored via `expo-secure-store`, never AsyncStorage.
- [ ] Upload failures (network drop mid-upload) don't leave a corrupt/partial file in Drive — upload to a temp name and rename/finalize only on full success, or verify checksum post-upload before marking complete.

---

## 14. Phase 8 — Google Drive Restore

```
New device → activate (Phase 4) → connect Drive → list backups
  → select → verify (§12.3 steps 1–4) → restore (§12.3 steps 5–8) → reinitialize
```

Show per-backup: date, size, Zyn version, database version, originating device, status.

**Definition of Done:**
- [ ] Restore reuses the exact §12.3 sequence — no separate/divergent restore code path.
- [ ] Listing backups handles zero-backups and Drive-auth-expired states with clear UI, not silent empty screens.

---

## 15. Phase 9 — Automatic Backup

Options: Off / Daily / Weekly. Runs opportunistically within OS background execution limits — do not assume exact-time execution.

Sequence each time the OS grants a background window: check if due → check Drive connection → check internet → run §12.2 → upload → update backup metadata. If any precondition is missing, skip silently and retry next opportunity — never corrupt data trying to force it.

**Definition of Done:**
- [ ] No automatic backup ever runs without first passing the same validation as manual backup.
- [ ] Missed windows (app not opened for days) don't queue up duplicate/overlapping backup attempts.

---

## 16. Phase 10 — Backup History + Retention

Table view: date, size, device, status. Actions: restore, delete, view details, manual backup, export.

**Default retention policy** (make configurable later, ship with this default): keep latest + last 7 daily + last 4 weekly. Enforce retention by deleting oldest-first from Drive after each successful upload, never before — don't delete old backups until the new one is confirmed good.

**Definition of Done:**
- [ ] Retention cleanup runs only after the new backup's checksum is verified server-side (i.e., post-upload).

---

## 17. Phase 11 — App Version Management

Admin dashboard fields: current stable version, minimum supported version, deprecated version range, maintenance notices, optional-update flag, feature flags (including the offline-grace-period value from §10.4). Device list shows each customer's app version.

**Definition of Done:**
- [ ] Mobile app checks minimum supported version on each `/validate` call and prompts a forced update if below threshold.

---

## 18. Phase 12 — Admin Privacy Boundary (enforce everywhere, not just this phase)

**Admin dashboard MAY show:** customer name/business/contact, device info, license status/expiration, last validation/seen, Drive connection status, last backup timestamp, payment records.

**Admin dashboard MUST NOT show, and no endpoint may return:** sales, products, inventory, ERP customer records, invoices, purchases, accounting data, ERP database contents, or plaintext backup contents. There is no "view customer ERP database" feature — do not build one even for support/debugging purposes.

**Definition of Done:**
- [ ] A code search for any admin API route confirms zero references to ERP-domain field names (products, inventory, invoices, etc.).

---

## 19. Security Specification

| Concern | Requirement |
|---|---|
| Local secrets (tokens, device auth, encryption keys) | `expo-secure-store` only |
| Backup encryption | AES-256-GCM, unique IV per backup |
| Key derivation from recovery credential | Argon2id (or PBKDF2 with ≥310,000 iterations if Argon2id unavailable in the crypto lib in use) |
| Checksum | SHA-256 |
| Recovery credential | Presented once at backup setup as a 24-word mnemonic or equivalent high-entropy code; explicitly labeled "save this — Zyn cannot recover it for you" |
| Backend transport | HTTPS only, HSTS enabled |
| Backend authZ | Every admin/mobile endpoint checks permissions server-side; never trust client-supplied role/status flags |
| Rate limiting | Activation and validation endpoints rate-limited per device/IP (define exact thresholds during Phase 4 implementation, log breaches) |
| Audit logging | Every admin mutation → `AdminAuditLog` entry |
| Env vars | `MONGODB_URI`, `BETTER_AUTH_SECRET`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, plus any Better Auth-required vars — never hardcoded, never logged |

Zyn's backend must never be able to decrypt a customer's `.zynbackup` — the recovery credential never leaves the customer's control or transits to Zyn's servers.

---

## 20. MongoDB Collections — Allow-List

**Permitted:** `admins`, `customers`, `devices`, `licenses`, `payments`, `activation_logs`, `admin_audit_logs`. Future: `app_versions`, `feature_flags`, `notifications`, `support_tickets`.

**Forbidden, permanently:** any collection mirroring ERP data — `products`, `transactions`, `invoices`, `inventory`, ERP-side `customers`, `purchases`, `accounting`. If a future feature seems to require one of these, that is a signal to stop and get explicit product sign-off — it is not an implementation decision.

---

## 21. What Not to Build (in V1)

Cloud ERP database · real-time ERP sync · multi-device conflict resolution · Mongo copies of SQLite tables · admin access to ERP data · exact-time background backup guarantees · permanent-license-key as the primary auth architecture · per-customer cloud databases · microservices without a concrete need · Kubernetes · any infrastructure not required by the phases above.

---

## 22. Rules for Coding Agents Working on This Project

Before writing code for any phase:
1. Inspect the existing project structure, current SQLite schema, and current export/import implementation.
2. Inspect the current permanent-license implementation before replacing it (Phase 4 supersedes it — don't delete it until Phase 4's activation flow is verified working).
3. Inspect existing auth (Better Auth config) and existing API conventions before adding new ones.
4. Reuse existing UI components and dependencies; do not add a new library where an existing one covers the need.

While implementing:
- Keep changes modular per phase; don't let a Phase 6 change silently touch Phase 3 admin code.
- Maintain backward compatibility with existing ERP functionality unless a phase explicitly supersedes it.
- TypeScript types on all new code; validate all API inputs server-side.
- Add loading states, empty states, and specific (not generic) error messages for every new UI flow.
- Add a database migration whenever a schema changes.
- Do not skip phases or reorder §5's sequence.

---

## 23. Success Criteria (V1 ship bar)

- [ ] Zyn Mobile works fully offline for normal ERP operation.
- [ ] Customer ERP data never appears in MongoDB, verified by code review against §20.
- [ ] Admin can fully manage customers, devices, and licenses (activate/suspend/revoke).
- [ ] Mobile periodically validates and survives temporary outages per §10.4.
- [ ] Existing export/import still works.
- [ ] `.zynbackup` files are created, validated, and encrypted before leaving the device.
- [ ] Manual Google Drive backup and restore both work, including a simulated failed-restore rollback.
- [ ] Admin dashboard cannot access ERP data — verified per §18.
- [ ] Automatic backup respects OS background constraints without ever corrupting data.
- [ ] Architecture leaves Phase 13 (sync) as additive, not a rebuild.
