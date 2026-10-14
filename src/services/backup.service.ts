import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { db } from '@/db/client';
import * as schema from '@/db/schema';
import { format } from 'date-fns';

const BACKUP_VERSION = 1;

// Every table in the schema, keyed by the name used in the exported JSON.
// Order matters on import: parents (referenced by FK) must be inserted
// before children (settings/categories before products, sales before
// saleItems, etc.) so foreign key references resolve.
const TABLE_ORDER = [
  ['settings', schema.settings],
  ['productCategories', schema.productCategories],
  ['products', schema.products],
  ['customers', schema.customers],
  ['suppliers', schema.suppliers],
  ['sales', schema.sales],
  ['saleItems', schema.saleItems],
  ['purchases', schema.purchases],
  ['purchaseItems', schema.purchaseItems],
  ['expenseCategories', schema.expenseCategories],
  ['expenses', schema.expenses],
  ['employees', schema.employees],
  ['salaryPayments', schema.salaryPayments],
  ['stockMovements', schema.stockMovements],
  ['payments', schema.payments],
] as const;

export interface BackupFile {
  version: number;
  exportedAt: number;
  businessName: string | null;
  tables: Record<string, unknown[]>;
}

export async function exportBackup(): Promise<string> {
  const tables: Record<string, unknown[]> = {};
  for (const [name, table] of TABLE_ORDER) {
    tables[name] = await db.select().from(table as never);
  }

  const businessRow = tables.settings.find(
    (s): s is { key: string; value: string | null } => (s as { key: string }).key === 'business_name',
  );

  const backup: BackupFile = {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    businessName: businessRow?.value ?? null,
    tables,
  };

  const filename = `zynmobile-backup-${format(new Date(), 'yyyy-MM-dd-HHmm')}.json`;
  const uri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(backup, null, 2));
  return uri;
}

export async function shareBackup(uri: string): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Save ZynMobile Backup' });
  }
}

export async function saveBackupToDevice(uri: string, filename: string): Promise<void> {
  if (Platform.OS === 'android') {
    const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (permissions.granted) {
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const newUri = await FileSystem.StorageAccessFramework.createFileAsync(permissions.directoryUri, filename, 'application/json');
      await FileSystem.writeAsStringAsync(newUri, base64, { encoding: FileSystem.EncodingType.Base64 });
    } else {
      throw new Error('Permission denied to save file.');
    }
  } else {
    // For iOS, the standard way to save to Files is via the Share sheet
    await shareBackup(uri);
  }
}

export function validateBackup(data: unknown): data is BackupFile {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<BackupFile>;
  if (typeof candidate.version !== 'number') return false;
  if (!candidate.tables || typeof candidate.tables !== 'object') return false;
  const requiredTables = TABLE_ORDER.map(([name]) => name);
  return requiredTables.every((name) => Array.isArray(candidate.tables![name]));
}

export async function readBackupFile(uri: string): Promise<BackupFile> {
  const content = await FileSystem.readAsStringAsync(uri);
  const parsed = JSON.parse(content);
  if (!validateBackup(parsed)) {
    throw new Error('This file is not a valid ZynMobile backup.');
  }
  return parsed;
}

/**
 * Wipes every table and reloads it from the backup, inside one transaction
 * (so a failure partway through can't leave the database half-restored).
 */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  await db.transaction(async (tx) => {
    // Delete in reverse dependency order.
    for (const [name, table] of [...TABLE_ORDER].reverse()) {
      if (backup.tables[name]) {
        await tx.delete(table as never);
      }
    }
    // Insert in forward dependency order.
    for (const [name, table] of TABLE_ORDER) {
      const rows = backup.tables[name];
      if (rows && rows.length > 0) {
        await tx.insert(table as never).values(rows as never);
      }
    }
  });
}

// ──────────────────────────────────────────────
// Cloud Backup & Sync (Zyn Suite Cloud)
// ──────────────────────────────────────────────

export interface CloudBackupSummary {
  id: string;
  createdAt: string;
  businessName: string;
  tableCounts: Record<string, number>;
  backupSize: number;
  note?: string;
  deviceId?: string;
  deviceName?: string;
  counterNumber?: number;
  counterName?: string;
}

export async function uploadBackupToCloud(
  note?: string
): Promise<{ success: boolean; backup?: CloudBackupSummary; error?: string }> {
  try {
    const { getDeviceId, getServerUrl, getSubscriptionData } = await import(
      '@/services/subscription.service'
    );
    const deviceId = await getDeviceId();
    const serverUrl = await getServerUrl();
    const subData = await getSubscriptionData();

    const tables: Record<string, unknown[]> = {};
    for (const [name, table] of TABLE_ORDER) {
      tables[name] = await db.select().from(table as never);
    }

    const businessRow = tables.settings.find(
      (s): s is { key: string; value: string | null } =>
        (s as { key: string }).key === 'business_name'
    );

    const backupPayload: BackupFile = {
      version: BACKUP_VERSION,
      exportedAt: Date.now(),
      businessName: businessRow?.value ?? null,
      tables,
    };

    const res = await fetch(`${serverUrl}/api/v1/mobile/backup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        deviceId,
        code: subData?.activationCode ?? undefined,
        businessName: backupPayload.businessName ?? undefined,
        version: BACKUP_VERSION,
        note: note ?? `Cloud backup from ${backupPayload.businessName || 'Zyn Mobile'}`,
        backupData: backupPayload,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Failed to upload cloud backup.' };
    }

    return { success: true, backup: data.backup };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Network error during cloud backup.';
    return { success: false, error: msg };
  }
}

export async function fetchCloudBackups(): Promise<{
  success: boolean;
  backups?: CloudBackupSummary[];
  error?: string;
}> {
  try {
    const { getDeviceId, getServerUrl } = await import('@/services/subscription.service');
    const deviceId = await getDeviceId();
    const serverUrl = await getServerUrl();

    const res = await fetch(
      `${serverUrl}/api/v1/mobile/backup?deviceId=${encodeURIComponent(deviceId)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }
    );

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Failed to fetch cloud backups.' };
    }

    return { success: true, backups: data.backups };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Network error fetching backups.';
    return { success: false, error: msg };
  }
}

export async function restoreBackupFromCloud(
  backupId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { getDeviceId, getServerUrl } = await import('@/services/subscription.service');
    const deviceId = await getDeviceId();
    const serverUrl = await getServerUrl();

    const res = await fetch(
      `${serverUrl}/api/v1/mobile/backup/${encodeURIComponent(backupId)}?deviceId=${encodeURIComponent(
        deviceId
      )}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }
    );

    const json = await res.json();
    if (!res.ok || !json.success || !json.backup?.data) {
      return { success: false, error: json.error || 'Failed to download cloud backup.' };
    }

    const backupData = json.backup.data;
    if (!validateBackup(backupData)) {
      return { success: false, error: 'Cloud backup contains invalid or corrupted schema.' };
    }

    await restoreBackup(backupData);
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error restoring cloud backup.';
    return { success: false, error: msg };
  }
}

