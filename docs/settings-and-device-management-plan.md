# ZynMobile & Dashboard: Settings Refactor & Remote Device Management Plan

---

## 1. Executive Summary & Root Cause Analysis

### Question 1: Why does the mobile app open into the POS even when the Web Dashboard says *"No devices connected yet. Click 'Connect New Device' to link your first counter phone"*?
* **Offline-First Architectural Fallback**: ZynMobile is built as an offline-first POS application. When a device is newly installed, unlinked, or not yet paired with a cloud workspace, the subscription service ([`getSubscriptionStatus()`](file:///c:/dev/erp/zyn-mobile/src/services/subscription.service.ts#L628)) falls back to **Step 3: 10-Day Local Offline Evaluation Trial**.
* **Unlinked State**: Because `zynmobile_subscription_data` does not exist in `SecureStore`, `trial.isSubscription` is `false` and `trial.status` is `'TRIAL'`.
* **Gate Check in `app/index.tsx`**: Since 10 days have not elapsed since installation, `trial.isExpired` is `false`. Therefore, the app allows entry and redirects to `/(tabs)`.
* **Verdict**: The mobile app is **not** logged in to `hakttechnologies@gmail.com`. It is running in standalone, disconnected offline evaluation mode. Because there was no visual banner or account card on the settings or home screen, it appeared to be logged in.

---

### Question 2: Why is there no account-related information in the mobile Settings page?
* Currently, [`zyn-mobile/app/settings/index.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/index.tsx) is a single, monolithic 1,400-line file that intersperses business inputs, currency, taxes, and receipt footer before rendering a small trial card at the very bottom.
* It lacks a top **Account / Store Hero Card** showing:
  - Account status: **Connected Cloud Account** vs. **Offline Evaluation Trial**.
  - Store identity (e.g. *Hakt Technologies*), owner email (`hakttechnologies@gmail.com`), active subscription tier, counter number, and hardware device UUID.
  - Quick action buttons to **Link Store Account / Sign In with Google** or **Sync / Unlink**.

---

### Question 3: Can we control Cashier Mode and Counter Register setup remotely from the Web Dashboard?
* **Yes!** In multi-counter retail environments, owners and store managers need centralized control from the web dashboard so that counter phones are locked to their specific registers (e.g., *Counter 1*, *Takeaway Counter*) and staff cannot disable Cashier Mode to view cost margins or alter tax settings.
* **Architecture**:
  1. Extend `Device` schema in MongoDB with `counterNumber`, `counterName`, and `isCashierMode`.
  2. Provide a **"Configure Terminal"** dialog in the web portal (`/portal/devices`) and admin devices table.
  3. When the mobile app validates with `/api/v1/mobile/validate` (on app startup, periodic sync, or foreground resume), it receives the remote configuration and automatically enforces the assigned counter number and cashier lock.

---

### Question 4: Should we refactor the mobile Settings page into a native drill-down hierarchy like standard iOS / Android settings apps?
* **Yes!** Moving from a bloated monolithic screen to a native grouped list pattern (Apple HIG / Google Material) provides:
  - A clean, modern **Hero Profile Card** at the top.
  - Grouped navigation rows with icons, descriptions, and chevrons.
  - Dedicated sub-screens for each domain (`/settings/business`, `/settings/account`, `/settings/cashier-security`, `/settings/counter`, etc.).
  - Isolation of state: saving business profile or tax settings doesn't re-render the whole page.

---

## 2. Proposed Architecture & System Design

```mermaid
flowchart TD
    subgraph WebDashboard["Web Portal & Admin (Next.js)"]
        A["Devices Page (/portal/devices)"] --> B["Configure Terminal Modal"]
        B --> C["Update Device Action (lib/actions/portal.ts)"]
        C --> D[("MongoDB: Device Collection\ncounterNumber, isCashierMode, counterName")]
        E["API: /api/v1/mobile/validate"] --> D
    end

    subgraph MobileDevice["ZynMobile App (Expo SDK 54 / Expo Router)"]
        F["DeviceLifecycleGate / Foreground Sync"] --> E
        E -- "Remote Config Payload" --> F
        F --> G["Update Local Drizzle SQLite (settings table)"]
        F --> H["Update useRoleStore (isCashierMode)"]
        
        I["Settings Root (/settings/index.tsx)\nHero Profile Card + Grouped Native Rows"]
        I --> J["/settings/business (Profile & Currency)"]
        I --> K["/settings/account (Cloud Account, Plan & Unlink)"]
        I --> L["/settings/cashier-security (Cashier Mode & PIN Lock)"]
        I --> M["/settings/counter (Register Number & Invoice Prefix)"]
        I --> N["/settings/tax (GSTIN & Tax Rates)"]
        I --> O["/settings/receipt (Receipt Message & Formatting)"]
        I --> P["/settings/payment-qr (UPI ID & Dynamic QR)"]
        I --> Q["/settings/printer (Bluetooth Thermal Setup)"]
        I --> R["/settings/backup (SQLite Export & Cloud Sync)"]
        I --> S["/settings/appearance (Dark/Light & Language)"]
    end
```

---

## 3. Detailed Implementation Tasks

### Phase 1: Web Dashboard Remote Device Control (`zyn-mobile-dashboard`)

#### 1.1 Database Schema Extension (`lib/models/Device.ts`)
Extend [`IDevice`](file:///c:/dev/erp/zyn-mobile-dashboard/lib/models/Device.ts) and Mongoose Schema:
```typescript
export interface IDevice extends Document {
  // Existing fields
  organizationId: string;
  userId: string;
  productId: "zyn_mobile" | "zyn_mini";
  deviceId: string;
  deviceName: string;
  platform: "android" | "ios" | "desktop" | "web";
  appVersion: string;
  lastSeenAt: Date;
  status: "active" | "blocked";
  customerId?: Types.ObjectId | string;
  deviceModel?: string;
  firstActivatedAt?: Date;

  // NEW: Remote POS Controls
  counterNumber?: number; // 0 = Single/Default, 1..10 = Dedicated Register
  counterName?: string;   // e.g. "Main Billing Desk", "Takeaway Bar"
  isCashierMode?: boolean; // When true, mobile client enforces Cashier Mode
  remoteConfigVersion?: number;
}
```

#### 1.2 Server Action for Device Remote Configuration (`lib/actions/portal.ts`)
Add `updateDeviceConfiguration`:
```typescript
export async function updateDeviceConfiguration(input: {
  deviceId: string;
  deviceName?: string;
  counterNumber?: number;
  isCashierMode?: boolean;
}): Promise<{ success: boolean; error?: string }>
```
* Verifies caller session and ensures device belongs to caller's active organization.
* Updates `deviceName`, `counterNumber`, and `isCashierMode`.
* Increments `remoteConfigVersion`.

#### 1.3 Update Mobile Validation Endpoint (`app/api/v1/mobile/validate/route.ts`)
In `validate/route.ts`, return the remote configuration in the response:
```typescript
return NextResponse.json({
  success: true,
  status: isExpired ? "EXPIRED" : "ACTIVE",
  customerName: subscription.customerName || "Subscribed Business",
  customerPhone: subscription.customerPhone,
  planName: subscription.planName,
  interval: subscription.interval,
  expiresAt: subscription.currentPeriodEnd.toISOString(),
  deviceId,
  accountEmail: device.userId,
  // Remote Device Config
  counterNumber: device.counterNumber ?? 0,
  counterName: device.deviceName,
  isCashierMode: device.isCashierMode ?? false,
  remoteConfigVersion: device.remoteConfigVersion ?? 1,
});
```

#### 1.4 Web UI: "Configure Terminal" Modal in Devices Page (`components/portal/configure-device-modal.tsx`)
Create a shadcn Base UI modal accessible from each row in [`PortalDevicesPage`](file:///c:/dev/erp/zyn-mobile-dashboard/app/%28portal%29/portal/devices/page.tsx):
* Counter Number Selector: `Single / Default`, `Counter 1`, `Counter 2`, `Counter 3`, `Counter 4`, `Counter 5`.
* Terminal Label input: e.g., *"Billing Register 1"*.
* Switch: **Enforce Cashier Mode** (Restrict terminal from altering inventory, changing tax rates, or viewing profit summaries).
* Save button with optimistic toast feedback.

---

### Phase 2: Mobile Settings Architecture Refactor (`zyn-mobile`)

#### 2.1 Route Directory Structure (`zyn-mobile/app/settings/`)
Update [`app/settings/_layout.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/_layout.tsx) with clean slide-from-right native headers:
```
zyn-mobile/app/settings/
├── _layout.tsx               # Native Stack with back buttons and titles
├── index.tsx                 # Hub: Hero Account Card + Grouped Navigation Rows
├── account.tsx               # Connected Store, Plan Tier, Device ID, Cloud Sync, Unlink
├── business.tsx              # Store Name, Phone, Address, Logo, Operating Currency
├── tax.tsx                   # GST/VAT Enabled, Tax Rate, Tax ID/GSTIN
├── receipt.tsx               # Receipt Footer Message & Format
├── payment-qr.tsx            # UPI ID, Payee Name & Static QR Upload
├── counter.tsx               # Local/Remote Counter Register Selector & Invoice Prefix
├── cashier-security.tsx      # Cashier Mode, Remote Lock Status, Owner PIN, Biometrics
├── printer.tsx               # Existing thermal printer management (retained)
├── backup.tsx                # Existing database backup/export (retained)
├── appearance.tsx            # Theme (Light/Dark/System) & App Language Picker
├── app-lock.tsx              # Existing PIN lock screen (retained)
└── set-pin.tsx               # Existing PIN setup modal (retained)
```

#### 2.2 Top Profile / Account Hero Card (`app/settings/index.tsx`)
Create an Apple HIG-styled Hero Banner at the top of the Settings Hub:
* **If Connected to Cloud Subscription**:
  - Store Logo / Initials Avatar
  - Store Name (e.g. *Hakt Technologies*)
  - Connected Email (e.g. *hakttechnologies@gmail.com*)
  - Plan Badge: `ZynMobile Starter • Active` (Emerald)
  - Sub-row: `Register: Counter 1` • `Hardware ID: 48B69A...`
  - Chevron right indicator -> leads to `/settings/account`
* **If in Local Evaluation Trial**:
  - Warning/Trial Avatar
  - Title: *Local Evaluation Trial*
  - Subtitle: *10-day offline trial (X days remaining)*
  - Button: **"Link Store Account"** (Opens login/Google Sign-In modal or `/settings/account`)

#### 2.3 Grouped Navigation Rows (`app/settings/index.tsx`)
Organized into standard grouped cards with icon tiles, bold titles, subtle subtitles, and chevrons:

1. **Store & Invoicing Group**:
   - `Business Identity & Currency` -> `/settings/business`
   - `Taxes & Compliance` -> `/settings/tax`
   - `Receipt Customization` -> `/settings/receipt`
   - `Payment QR & UPI` -> `/settings/payment-qr`

2. **Terminal & Security Group**:
   - `Counter & Register` -> `/settings/counter`
   - `Cashier Mode & Permissions` -> `/settings/cashier-security`

3. **Hardware & Sync Group**:
   - `Thermal Printer` -> `/settings/printer`
   - `Data Backup & Restore` -> `/settings/backup`

4. **App Preferences Group**:
   - `Appearance & Language` -> `/settings/appearance`

---

### Phase 3: Mobile Remote Configuration Sync (`zyn-mobile`)

#### 3.1 Synchronize Remote Device Settings (`subscription.service.ts`)
Extend [`syncSubscription()`](file:///c:/dev/erp/zyn-mobile/src/services/subscription.service.ts#L509):
* When the server returns `{ counterNumber, isCashierMode }`:
  - If `counterNumber` is present, update SQLite setting `counter_number`.
  - If `isCashierMode` is returned:
    - Update `useRoleStore.getState().setCashierMode(isCashierMode)`.
    - If enforced remotely, flag `remoteEnforced: true` so local staff cannot disable it without owner PIN or admin web unlock.
  - Store `accountEmail` in `SecureStore` for hero card presentation.

#### 3.2 Add Account Management Subpage (`app/settings/account.tsx`)
Provides a dedicated screen for:
* Workspace & Store Account Details (Email, Organization Name).
* Subscription Plan Tier, Billing Interval, and Expiration Date.
* Hardware Device UUID with copy-to-clipboard button.
* Device Slot Status (Registered & Active).
* **"Sync Now"** button to manually fetch latest plan and terminal configuration.
* **"Unlink Device / Sign Out"** with confirmation dialog.

---

### Phase 4: Multi-Tenant Offline Data Isolation & Sign-In / Logout Architecture

#### 4.1 The Core Dilemma: What Happens to Offline SQLite Data on Logout?
* **Current Behavior**: ZynMobile uses a single SQLite database file ([`zynmobile.db`](file:///c:/dev/erp/zyn-mobile/src/db/client.ts#L5)). If User A logs out and User B logs in on the same phone, both would share the exact same local products, customer ledger, and sales history. This creates severe security, privacy, and inventory cross-contamination risks.
* **Industry Standard Solution (Square / Toast / Shopify POS)**:
  1. **Strict Data Segregation on Account Switch**:
     When signing out or unlinking from Store A to switch to Store B:
     - The app prompts the merchant with an alert:
       > *"Unlinking will remove local store data from this terminal. An automatic backup will be created on this device before signing out."*
     - The app creates an automatic SQLite snapshot in `FileSystem.documentDirectory + 'backups/'` (`backup_hakttechnologies_20260926.sqlite`).
     - The local SQLite tables (`products`, `sales`, `customers`, `suppliers`, `expenses`, `settings`) are cleanly purged so Store B starts with zero residual data.
  2. **Trial-to-Paid Graceful Migration (First-Time Sign In)**:
     - When an unlinked device has been operating in **10-Day Local Trial**, the merchant often added 10–20 real products and tested sales.
     - When they click **"Link Store Account" / "Sign in with Google"**, the app detects existing local data and asks:
       > **"Existing Store Data Found"**
       > *"Would you like to keep the products and records you created during your trial, or start with a fresh store register?"*
       > **[Keep Trial Data]** (Default: smoothly attaches their trial inventory to their paid subscription)
       > **[Start Fresh]** (Clears trial test items)

#### 4.2 Sign-In / Logout UX & Security Model
* **Owner-Protected Sign Out**:
  - Cashiers in Cashier Mode **cannot** see the Sign Out button or unlink the terminal.
  - Tapping **"Unlink / Sign Out"** in `/settings/account` prompts for the **Owner PIN** to prevent unauthorized terminal disruption.
* **Multi-Modal Sign In**:
  - In `/settings/account`, the user can sign in via:
    1. **Continue with Google** (one-tap native bottom-sheet)
    2. **Email & Password** (store login)
    3. **Scan Pairing QR** (displayed in web dashboard)
    4. **Manual Activation Code** (`ZYN-XXXXXX`)

---

### Phase 5: Subscription Expiration Lifecycle (3-Day Grace Period) & Absolute Remote Disconnect Policy

#### 5.1 Remote Disconnect / Web Logout Policy: Absolute Logout (Zero Fallback to Trial)
* **The Problem**: Previously, when an admin removed a device from the web portal, `unlinkSubscription()` deleted cloud keys, which accidentally caused `getSubscriptionStatus()` to fall back to the 10-day local offline trial. As a result, the device appeared to remain logged in.
* **The Rule**:
  - A device that was linked and subsequently disconnected by an administrator has had its authorization **revoked**.
  - It must **never** fall back to local trial mode.
  - When disconnected:
    1. Local SecureStore marks `device_revoked: 'true'`.
    2. Local database backup is archived.
    3. The app redirects to [`trial-expired.tsx`](file:///c:/dev/erp/zyn-mobile/app/trial-expired.tsx).
    4. The screen displays: **"Device Disconnected by Administrator"** with a clear message:
       > *"This terminal's pairing was removed from your store workspace. To reconnect this counter, sign in with an authorized account or scan a new pairing QR code."*
    5. The app remains completely logged out until re-authenticated.

#### 5.2 Subscription Expiration Lifecycle: The 3-Day Grace Period
* **Never Reverts to Trial**: A customer whose paid subscription has ended has already completed evaluation. The device must remain identified as a paid customer with an expired plan.
* **The 3-Tier Lifecycle**:
  ```mermaid
  stateDiagram-v2
      [*] --> Active: Active Paid Period
      Active --> GracePeriod: Period Ends (Day 0)
      GracePeriod --> HardLockout: After 3 Days Unpaid
      GracePeriod --> Active: Admin Renews / Payment Confirmed
      HardLockout --> Active: Admin Renews & Tap Sync
  ```
  1. **Tier 1: Active Subscription** (`now <= expiresAt`):
     - Full POS functionality, normal operational UI.
  2. **Tier 2: 3-Day Grace Period** (`expiresAt < now <= expiresAt + 3 days`):
     - **Why**: Protects merchants from sudden checkout failure during a busy shift when a payment card fails or renewal is processing.
     - POS transactions and printing continue to function normally.
     - Persistent top amber banner:
       > *"⚠️ Subscription expired on [Date]. 3-Day Grace Period active (X days left). Please renew in your Web Dashboard to avoid counter interruption."*
  3. **Tier 3: Hard Lockout** (`now > expiresAt + 3 days`):
     - Entry into POS `/(tabs)` is blocked.
     - App immediately redirects to [`trial-expired.tsx`](file:///c:/dev/erp/zyn-mobile/app/trial-expired.tsx).
     - Screen Title: **"Subscription Expired"**.
     - Screen Subtitle: *"Your 3-day grace period has ended. Please renew your plan in the Web Dashboard."*
     - Action Buttons:
       - **"Check Renewal / Sync Now"** (instant re-validation with server).
       - **"Open Web Dashboard"** / **"Contact Support"**.

---

## 6. Verification & Testing Protocol

| Test Case | Steps to Execute | Expected Outcome |
| :--- | :--- | :--- |
| **1. Unlinked vs Cloud Distinction** | Open mobile app in fresh/unlinked state. Inspect Settings. | Hero banner displays *"Local Offline Evaluation Trial (X days left)"* with a button to *"Link Store Account"*. No confusion with cloud account. |
| **2. Account Linking via Google/Email** | In `/settings/account`, link device with `hakttechnologies@gmail.com`. | Mobile pairs device slot; hero banner updates to *"Hakt Technologies • ZynMobile Starter"*. Web dashboard immediately lists device in `/portal/devices`. |
| **3. Trial Data Migration Prompt** | Create 2 items in trial mode, then sign in with Google. | Prompt asks *"Keep Trial Data or Start Fresh?"*. Choosing Keep preserves items under the paid store account. |
| **4. Sign Out Data Isolation & Backup** | In `/settings/account`, enter Owner PIN and tap *"Sign Out / Unlink"*. | Automatic local backup created in documents folder; tables reset; device returns to clean unlinked state without data leakage. |
| **5. Web Remote Cashier Lock** | In web dashboard `/portal/devices`, open *"Configure Terminal"* on the device. Toggle *"Enforce Cashier Mode"* ON and save. | On next sync / launch, mobile enters Cashier Mode automatically. Restrictions apply to catalog editing and sales deletion. |
| **6. Web Remote Counter Assignment** | In web dashboard, assign device to *"Counter 2"*. Save. | Mobile syncs; invoice preview switches to `SALE-YYMMDD-2001`. |
| **7. Settings Drill-down UX** | Navigate to `/settings`, tap each section (Business, Tax, Receipt, QR, Counter, Appearance). | Smooth stack transition to dedicated sub-page. Changes save cleanly with toast feedback without affecting other sections. |
| **8. Disconnect / Unlink** | In web dashboard, click *"Disconnect Device"*. | On mobile app launch / foreground, device is unlinked, local SecureStore cleaned, and redirected to activation screen with alert. |

---

## 7. File Change Summary

### Web Dashboard (`zyn-mobile-dashboard`):
* [`lib/models/Device.ts`](file:///c:/dev/erp/zyn-mobile-dashboard/lib/models/Device.ts): Add `counterNumber`, `counterName`, `isCashierMode`.
* [`lib/actions/portal.ts`](file:///c:/dev/erp/zyn-mobile-dashboard/lib/actions/portal.ts): Add `updateDeviceConfiguration` server action.
* [`app/api/v1/mobile/validate/route.ts`](file:///c:/dev/erp/zyn-mobile-dashboard/app/api/v1/mobile/validate/route.ts): Return `counterNumber`, `counterName`, `isCashierMode`, `accountEmail`.
* [`components/portal/configure-device-modal.tsx`](file:///c:/dev/erp/zyn-mobile-dashboard/components/portal/configure-device-modal.tsx): Create terminal config dialog using shadcn Base UI.
* [`app/(portal)/portal/devices/page.tsx`](file:///c:/dev/erp/zyn-mobile-dashboard/app/%28portal%29/portal/devices/page.tsx): Add configure terminal button and counter badge to devices table.

### Mobile App (`zyn-mobile`):
* [`app/settings/_layout.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/_layout.tsx): Register sub-routes in native stack.
* [`app/settings/index.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/index.tsx): Refactor to Apple HIG grouped list with Hero Profile Card.
* [`app/settings/account.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/account.tsx): Create Cloud Account & Subscription details screen with Sign In / Sign Out actions.
* [`app/settings/business.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/business.tsx): Create Business Identity & Currency editor.
* [`app/settings/tax.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/tax.tsx): Create Tax & GSTIN configuration screen.
* [`app/settings/receipt.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/receipt.tsx): Create Receipt Footer & Formatting screen.
* [`app/settings/payment-qr.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/payment-qr.tsx): Create UPI & Static QR screen.
* [`app/settings/counter.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/counter.tsx): Create Counter Register assignment screen.
* [`app/settings/cashier-security.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/cashier-security.tsx): Create Cashier Mode & PIN screen.
* [`app/settings/appearance.tsx`](file:///c:/dev/erp/zyn-mobile/app/settings/appearance.tsx): Create Theme & Language picker screen.
* [`src/services/subscription.service.ts`](file:///c:/dev/erp/zyn-mobile/src/services/subscription.service.ts): Process remote config in `syncSubscription`, handle data isolation on unlink.

