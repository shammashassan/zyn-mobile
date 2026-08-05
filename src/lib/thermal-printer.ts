// This is the ONE file that references the underlying thermal-printing
// package directly. If @finan-me/react-native-thermal-printer is ever
// swapped out (see README's Package Selection Policy notes — this pick
// carries a documented audit-trail risk flagged for human review), every
// other file in the app keeps working unchanged as long as this module's
// exported shape stays the same.
import { ThermalPrinter } from '@finan-me/react-native-thermal-printer';

export type PrinterAddress = string; // 'bt:AA:BB:CC:DD:EE:FF' | 'ble:AA:BB:CC:DD:EE:FF'

export interface DiscoveredPrinter {
  address: PrinterAddress;
  name: string;
  paired: boolean;
}

export type ReceiptAlign = ThermalPrinter.PrintAlignment;

// Re-exported as-is: the library's own document-node union already covers
// everything PRD §8's receipt formats need (text, line, columns, table, qr,
// image, feed, cut). Keeping this alias (rather than duplicating the union)
// means our receipt builders stay correct even if the library adds fields.
export type ReceiptNode = ThermalPrinter.Node;

export type PaperWidthMm = 58 | 80;

/** Scans for both paired and nearby (Classic + BLE) Bluetooth printers. */
export async function scanForPrinters(): Promise<DiscoveredPrinter[]> {
  const deviceMap = new Map<string, DiscoveredPrinter>();

  const addDevice = (d: any, isPaired: boolean) => {
    if (!d || !d.address) return;
    const addr = d.address;
    deviceMap.set(addr, { address: addr, name: d.name || addr, paired: isPaired });
  };

  const subPaired = ThermalPrinter.addDiscoveryEventListener('EVENT_DEVICE_ALREADY_PAIRED', (data) => {
    try {
      if (data?.devices) {
        const parsed = typeof data.devices === 'string' ? JSON.parse(data.devices) : data.devices;
        const list = Array.isArray(parsed) ? parsed : [parsed];
        list.forEach((item) => addDevice(item, true));
      }
    } catch {}
  });

  const subFound = ThermalPrinter.addDiscoveryEventListener('EVENT_DEVICE_FOUND', (data) => {
    try {
      if (data?.device) {
        const parsed = typeof data.device === 'string' ? JSON.parse(data.device) : data.device;
        addDevice(parsed, false);
      }
    } catch {}
  });

  try {
    const initial = await ThermalPrinter.scanDevices();
    initial?.paired?.forEach((d) => addDevice(d, true));
    initial?.found?.forEach((d) => addDevice(d, false));
  } catch {}

  // Wait 3 seconds for asynchronous native Bluetooth discovery events
  await new Promise((resolve) => setTimeout(resolve, 3000));

  try {
    subPaired.remove();
    subFound.remove();
  } catch {}

  return Array.from(deviceMap.values());
}

/** Prints one receipt document to one printer address. Throws on failure. */
export async function printDocument(
  address: PrinterAddress,
  content: ReceiptNode[],
  paperWidthMm: PaperWidthMm = 58,
): Promise<void> {
  let targetAddress = address.trim();
  if (!targetAddress.startsWith('bt:') && !targetAddress.startsWith('ble:')) {
    targetAddress = `bt:${targetAddress}`;
  }

  try {
    const result = await ThermalPrinter.printReceipt({
      printers: [{ address: targetAddress, options: { paperWidthMm } }],
      documents: [content],
    });
    console.log('[ThermalPrinter] printReceipt result:', JSON.stringify(result));
    if (result && result.success === false) {
      throw new Error(`Connection to printer failed (${targetAddress}). Ensure the printer is powered on, in range, and paired via Bluetooth.`);
    }
  } catch (err: any) {
    console.error('[ThermalPrinter] printReceipt error:', err);
    // If the error already has a friendly message (e.g. from the result.success check above),
    // rethrow it as-is so callers see the original text rather than a double-wrapped generic.
    if (err?.message) throw err;
    throw new Error('Could not send document to printer. Ensure printer is powered on and paired.');
  }
}
