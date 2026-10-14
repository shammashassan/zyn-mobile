# Specification: Licensing Lifecycle, Grace Period & Dedicated Status Screens

**Date:** 2026-09-26  
**Status:** Approved for Implementation (`/goal`)  
**Scope:** `zyn-mobile` (Expo React Native POS Terminal)

---

## 1. Problem Statement & Motivation

Previously, `app/trial-expired.tsx` was overloaded to handle four completely different business situations:
1. An offline evaluation trial running out of its 10-day period.
2. A paid business subscription expiring.
3. A terminal being unlinked/disconnected by an administrator from the dashboard.
4. A terminal being blocked for security reasons.

This caused severe UX confusion:
- Paying business owners and counter cashiers saw screens saying *"10-Day Free Trial Expired"* and *"Call the developer to get an unlock key"*, even though they had an active cloud subscription and only unlinked an iPad or counter phone.
- There was no grace period: if a subscription reached its billing date, it risked immediate lockout even if payment was processing.
- A single overloaded file with conditional headers was brittle and difficult to maintain.

---

## 2. Architecture & Lifecycles

```
                                      Device Health Check
                                               │
               ┌───────────────────────────────┼───────────────────────────────┐
               ▼                               ▼                               ▼
       Status: BLOCKED                Status: UNREGISTERED            Status: EXPIRED
               │                       (Admin Unlinked)                (Paid Subscription)
               ▼                               ▼                               ▼
     /device-blocked                  /device-unlinked                         │
(Strict Security Lockout)        (Re-pair / Google Re-link)                    │
                                                                               ▼
                                                                  Is within 3-day grace period?
                                                                      ├── YES: Allow POS sales + Show Grace Banner
                                                                      └── NO:  Redirect to /subscription-lapsed
```

### The 4 Distinct Lifecycles:

| State | Route | Triggers When | Primary UI Message | Primary User Actions |
| :--- | :--- | :--- | :--- | :--- |
| **Offline Trial Expired** | `/trial-expired` | Local 10-day countdown reaches 0 (`isSubscription: false`) | *"10-Day Evaluation Ended"* | Subscribe with Google, Scan QR / Enter Code, Developer WhatsApp/Call/Email |
| **Terminal Unlinked** | `/device-unlinked` | Admin clicked "Disconnect" in web dashboard (`status === 'UNREGISTERED'`) | *"Terminal Disconnected from [Store Name]"* | Continue with Google (re-link slot), Scan Pairing Code |
| **Subscription Overdue (Grace)** | In-App Banner on POS | Subscription period ended, but within 3 days past expiry | *"Payment Overdue · X days remaining in grace period"* | Non-blocking; tap to open billing portal |
| **Subscription Lapsed** | `/subscription-lapsed` | Subscription ended and 3-day grace period elapsed | *"Subscription Renewal Required for [Plan Name]"* | Open Web Billing Portal, Refresh Sync, Switch Account |
| **Device Blocked** | `/device-blocked` | Admin set terminal status to `"blocked"` | *"Terminal Security Lock"* | Read-only hardware UUID + Contact Workspace Owner |

---

## 3. Data Contracts & Calculations (`subscription.service.ts`)

### Grace Period Logic
```ts
export const GRACE_PERIOD_DAYS = 3;
```
For a subscription with `expiresAt`:
- `now = Date.now()`
- `expiryTime = new Date(expiresAt).getTime()`
- `graceExpiryTime = expiryTime + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000`
- `isInGracePeriod = now >= expiryTime && now < graceExpiryTime`
- `isPastGracePeriod = now >= graceExpiryTime`
- `graceDaysRemaining = Math.max(0, Math.ceil((graceExpiryTime - now) / (1000 * 60 * 60 * 24)))`

### `SubscriptionStatus` Contract
```ts
export interface SubscriptionStatus {
  deviceId: string;
  isActivated: boolean;
  isExpired: boolean;
  isSubscription: boolean;
  isSuspended: boolean;
  isBlocked: boolean;
  isRevoked: boolean;
  isTrialExpired: boolean;
  status: SubscriptionStatusType; // 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'BLOCKED' | 'REVOKED' | 'UNREGISTERED' | 'TRIAL'
  daysRemaining: number;
  trialStartedAt: Date | null;
  expiresAt: Date | null;
  
  // Grace period extensions:
  isInGracePeriod: boolean;
  isPastGracePeriod: boolean;
  graceDaysRemaining: number;

  customerName?: string;
  customerPhone?: string;
  planName?: string;
  interval?: 'monthly' | 'annual' | 'lifetime';
  activationCode?: string;
  lastSyncedAt?: Date | null;
  serverUrl?: string;
  accountEmail?: string;
  counterNumber?: number;
  counterName?: string;
  isCashierMode?: boolean;
}
```

---

## 4. Routing & Gate Architecture (`app/_layout.tsx`)

Replace the old `TrialGate` with `LicensingGate`:

```tsx
function LicensingGate() {
  const { data: trial } = useTrialStatus();
  const rootNavigationState = useRootNavigationState();
  const segments = useSegments();
  const isLocked = useAppLockStore((s) => s.isLocked);

  useEffect(() => {
    if (!rootNavigationState?.key || !trial) return;
    if (isLocked) return;

    const currentRoute = segments[0] as string | undefined;
    const allowedWhitelistedRoutes = [
      'onboarding',
      'trial-expired',
      'device-unlinked',
      'subscription-lapsed',
      'device-blocked',
      'lock',
    ];

    if (currentRoute && allowedWhitelistedRoutes.includes(currentRoute)) return;

    // 1. Terminal Blocked
    if (trial.isBlocked || trial.status === 'BLOCKED') {
      router.replace('/device-blocked');
      return;
    }

    // 2. Terminal Unlinked by Admin
    if (trial.isRevoked || trial.status === 'UNREGISTERED') {
      router.replace('/device-unlinked');
      return;
    }

    // 3. Paid Subscription Expired & Past Grace Period
    if (trial.isSubscription && trial.isPastGracePeriod) {
      router.replace('/subscription-lapsed');
      return;
    }

    // 4. Offline Trial Expired
    if (!trial.isSubscription && trial.isTrialExpired) {
      router.replace('/trial-expired');
      return;
    }
  }, [trial, rootNavigationState?.key, segments, isLocked]);

  return null;
}
```

---

## 5. UI Screen Implementation Specifications

### A. `app/device-unlinked.tsx`
- **Icon**: `Unlink` / `Smartphone` with subtle amber/blue pulse badge.
- **Title**: `Terminal Disconnected`
- **Subtitle**: `This device was unlinked from "${trial.customerName || 'your business'}" by an administrator.`
- **Hardware UUID Card**: Displays `deviceId` with 1-tap copy.
- **Actions**:
  1. Primary Button: **Continue with Google** (`activateWithGoogle`) — re-authenticates and claims an active slot.
  2. Secondary Row:
     - **Scan Pairing Code** (`BarcodeScannerModal`).
     - **Enter Counter Code** (`ActivationModal`).

### B. `app/subscription-lapsed.tsx`
- **Icon**: `CreditCard` / `CalendarX2` with amber pulse.
- **Title**: `Subscription Renewal Required`
- **Subtitle**: `The subscription for "${trial.planName || 'Handheld ERP'}" has lapsed and the 3-day grace period has ended.`
- **Details Card**: Shows Plan Name, Expiry Date, Counter Assignment, and Hardware UUID.
- **Actions**:
  1. Primary Button: **Open Billing Portal** (launches `WebBrowser.openBrowserAsync(`${serverUrl}/portal/billing`)`).
  2. Secondary Row:
     - **Refresh Sync** (`useSyncSubscription`) to immediately unlock if payment was completed.
     - **Switch Account** (Google login or code).

### C. `app/device-blocked.tsx`
- **Icon**: `ShieldAlert` with crimson destructive glow.
- **Title**: `Terminal Security Lock`
- **Subtitle**: `This hardware terminal has been blocked by your organization administrator. Local database access is locked.`
- **Details Card**: Shows Hardware UUID, Device Model, and Block Date.
- **Actions**: "Contact Administrator" (read-only guidance; no self-serve re-activation).

### D. `app/trial-expired.tsx`
- Retained purely for 10-day offline evaluation expiration.
- Cleaned of any conditional unlinked/subscription branches.

### E. `components/shared/subscription-grace-banner.tsx`
- A sleek, floating or top banner mounted above the POS view when `trial.isInGracePeriod === true`.
- Text: `Payment overdue · ${trial.graceDaysRemaining} day(s) left in grace period · Tap to renew`
- Tapping opens the portal billing URL directly.

---

## 6. Verification Plan
1. **TypeScript Typecheck**: `npx tsc --noEmit` on `zyn-mobile`.
2. **Dashboard Production Build**: `npm run build` on `zyn-mobile-dashboard` ensuring zero regressions.
3. **Flow Verifications**:
   - Verify unlinking triggers `/device-unlinked`.
   - Verify grace period calculation (days 1–3) allows billing with banner.
   - Verify past grace period triggers `/subscription-lapsed`.
   - Verify offline trial triggers `/trial-expired`.
   - Verify blocked status triggers `/device-blocked`.
