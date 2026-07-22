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
  const { paired, found } = await ThermalPrinter.scanDevices();
  const toDiscovered = (list: ThermalPrinter.BluetoothDevice[], isPaired: boolean): DiscoveredPrinter[] =>
    list.map((d) => ({ address: d.address, name: d.name || d.address, paired: isPaired }));
  return [...toDiscovered(paired ?? [], true), ...toDiscovered(found ?? [], false)];
}

/** Prints one receipt document to one printer address. Throws on failure. */
export async function printDocument(
  address: PrinterAddress,
  content: ReceiptNode[],
  paperWidthMm: PaperWidthMm = 58,
): Promise<void> {
  const result = await ThermalPrinter.printReceipt({
    printers: [{ address, options: { paperWidthMm } }],
    documents: [content],
  });
  if (!result?.success) {
    throw new Error('Printer did not confirm the job completed');
  }
}
