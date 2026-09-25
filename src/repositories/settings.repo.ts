import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { settings } from '@/db/schema';

export type SettingsMap = Record<string, string | null>;

export const SETTINGS_KEYS = {
  businessName: 'business_name',
  businessType: 'business_type',
  businessCurrency: 'business_currency',
  currencySymbol: 'currency_symbol',
  taxEnabled: 'tax_enabled',
  taxLabel: 'tax_label',
  taxNumber: 'tax_number',
  taxRate: 'tax_rate',
  address: 'address',
  phone: 'phone',
  logoPath: 'logo_path',
  receiptFooter: 'receipt_footer',
  thermalPrinterAddress: 'thermal_printer_address',
  appPinHash: 'app_pin_hash',
  appLockEnabled: 'app_lock_enabled',
  appLockBiometric: 'app_lock_biometric',
  appLockGraceMinutes: 'app_lock_grace_minutes',
  themeMode: 'theme_mode',
  onboardingComplete: 'onboarding_complete',
  qrCodeMode: 'qr_code_mode',
  qrCodeImagePath: 'qr_code_image_path',
  qrCodeUpiId: 'qr_code_upi_id',
  qrCodePayeeName: 'qr_code_payee_name',
  counterNumber: 'counter_number',
} as const;

export async function getAllSettings(): Promise<SettingsMap> {
  const rows = await db.select().from(settings);
  const map: SettingsMap = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

export async function setSettings(entries: SettingsMap): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    await setSetting(key, value);
  }
}

export async function isOnboardingComplete(): Promise<boolean> {
  const value = await getSetting(SETTINGS_KEYS.onboardingComplete);
  return value === 'true';
}
