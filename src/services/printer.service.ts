import * as thermalPrinter from '@/lib/thermal-printer';
import type { ReceiptNode, PaperWidthMm } from '@/lib/thermal-printer';
import { getSetting, SETTINGS_KEYS } from '@/repositories/settings.repo';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import type { Sale, SaleItem, Purchase, PurchaseItem, SalaryPayment, Employee } from '@/db/schema';

export type SaleWithItems = Sale & { items: SaleItem[] };
export type PurchaseWithItems = Purchase & { items: PurchaseItem[] };
export type SalaryPaymentWithEmployee = SalaryPayment & { employee: Employee };

interface BusinessInfo {
  name: string;
  address: string | null;
  phone: string | null;
  taxLabel: string | null;
  taxNumber: string | null;
  receiptFooter: string | null;
  currencySymbol: string;
}

function sanitizeSymbolForPrinter(symbol: string): string {
  if (!symbol) return 'Rs. ';
  if (symbol === '₹') return 'Rs. ';
  // If symbol contains non-ASCII characters outside 0x00-0x7F, fallback to Rs. or ASCII
  if (/[^\x00-\x7F]/.test(symbol)) {
    return 'Rs. ';
  }
  return symbol.endsWith(' ') ? symbol : `${symbol} `;
}

async function getBusinessInfo(): Promise<BusinessInfo> {
  const rawSymbol = (await getSetting(SETTINGS_KEYS.currencySymbol)) || '₹';
  return {
    name: (await getSetting(SETTINGS_KEYS.businessName)) || 'My Shop',
    address: await getSetting(SETTINGS_KEYS.address),
    phone: await getSetting(SETTINGS_KEYS.phone),
    taxLabel: await getSetting(SETTINGS_KEYS.taxLabel),
    taxNumber: await getSetting(SETTINGS_KEYS.taxNumber),
    receiptFooter: (await getSetting(SETTINGS_KEYS.receiptFooter)) || 'Thank you! Visit again.',
    currencySymbol: sanitizeSymbolForPrinter(rawSymbol),
  };
}

function header(business: BusinessInfo, includeTax: boolean): ReceiptNode[] {
  const nodes: ReceiptNode[] = [
    { type: 'text', content: business.name.toUpperCase(), style: { align: 'center', bold: true, size: 2 } },
  ];
  if (business.address) {
    nodes.push({ type: 'text', content: business.address, style: { align: 'center' } });
  }
  if (business.phone) {
    nodes.push({ type: 'text', content: `Tel: ${business.phone}`, style: { align: 'center' } });
  }
  if (includeTax && business.taxNumber) {
    nodes.push({
      type: 'text',
      content: `${business.taxLabel ?? 'Tax'}: ${business.taxNumber}`,
      style: { align: 'center' },
    });
  }
  nodes.push({ type: 'line' });
  return nodes;
}

function itemsTable(items: { productName: string; quantity: number; unit: string; unitPrice: number; total: number }[], symbol: string): ReceiptNode {
  return {
    type: 'table',
    headers: ['ITEM', 'QTY', 'PRICE', 'AMT'],
    rows: items.map((i) => [
      i.productName,
      `${i.quantity} ${i.unit}`,
      formatMoney(i.unitPrice, symbol),
      formatMoney(i.total, symbol),
    ]),
    columnWidths: [40, 20, 20, 20],
    alignments: ['left', 'center', 'right', 'right'],
  };
}

function footer(business: BusinessInfo): ReceiptNode[] {
  return [
    { type: 'line' },
    { type: 'text', content: business.receiptFooter ?? '', style: { align: 'center' } },
    { type: 'line' },
    { type: 'feed', lines: 2 },
    { type: 'cut' },
  ];
}

function buildWalkinReceipt(sale: SaleWithItems, business: BusinessInfo): ReceiptNode[] {
  const symbol = business.currencySymbol;
  return [
    ...header(business, false),
    {
      type: 'columns',
      columns: [
        { content: `Date: ${format(sale.createdAt, 'dd MMM yyyy  HH:mm')}`, width: 100 },
      ],
    },
    { type: 'text', content: `Receipt: ${sale.saleNumber}` },
    { type: 'line' },
    itemsTable(sale.items, symbol),
    { type: 'line' },
    { type: 'text', content: `TOTAL:  ${formatMoney(sale.total, symbol)}`, style: { align: 'right', bold: true, size: 2 } },
    { type: 'text', content: `Payment: ${sale.paymentMethod}` },
    {
      type: 'text',
      content: `Received: ${formatMoney(sale.amountPaid, symbol)}     Change: ${formatMoney(sale.changeAmount, symbol)}`,
    },
    ...footer(business),
  ];
}

function buildB2BReceipt(sale: SaleWithItems, business: BusinessInfo): ReceiptNode[] {
  const symbol = business.currencySymbol;
  const nodes: ReceiptNode[] = [
    ...header(business, true),
    { type: 'text', content: `INVOICE: ${sale.saleNumber}`, style: { bold: true } },
    { type: 'text', content: `Date: ${format(sale.createdAt, 'dd MMM yyyy  HH:mm')}` },
    { type: 'line' },
    { type: 'text', content: `Customer: ${sale.customerName}` },
    { type: 'line' },
    itemsTable(sale.items, symbol),
    { type: 'line' },
    { type: 'columns', columns: [{ content: 'Subtotal:', width: 60 }, { content: formatMoney(sale.subtotal, symbol), width: 40, align: 'right' }] },
  ];
  if (sale.discountAmount > 0) {
    nodes.push({
      type: 'columns',
      columns: [
        { content: 'Discount:', width: 60 },
        { content: `-${formatMoney(sale.discountAmount, symbol)}`, width: 40, align: 'right' },
      ],
    });
  }
  if (sale.taxAmount > 0) {
    nodes.push({
      type: 'columns',
      columns: [
        { content: `${business.taxLabel ?? 'Tax'} (${sale.taxRate}%):`, width: 60 },
        { content: `+${formatMoney(sale.taxAmount, symbol)}`, width: 40, align: 'right' },
      ],
    });
  }
  nodes.push(
    { type: 'line' },
    { type: 'text', content: `TOTAL:  ${formatMoney(sale.total, symbol)}`, style: { align: 'right', bold: true, size: 2 } },
    { type: 'text', content: `Payment: ${sale.paymentMethod}` },
  );
  if (sale.paymentMethod !== 'credit') {
    nodes.push({
      type: 'text',
      content: `Received: ${formatMoney(sale.amountPaid, symbol)}     Change: ${formatMoney(sale.changeAmount, symbol)}`,
    });
  }
  nodes.push({ type: 'line' }, { type: 'text', content: `Status: ${sale.status.toUpperCase()}`, style: { align: 'center', bold: true } });
  nodes.push(...footer(business));
  return nodes;
}

function buildPurchaseReceipt(purchase: PurchaseWithItems, business: BusinessInfo): ReceiptNode[] {
  const symbol = business.currencySymbol;
  return [
    { type: 'text', content: business.name.toUpperCase(), style: { align: 'center', bold: true, size: 2 } },
    { type: 'line' },
    { type: 'text', content: `PURCHASE: ${purchase.purchaseNumber}`, style: { bold: true } },
    { type: 'text', content: `Date: ${format(purchase.createdAt, 'dd MMM yyyy')}` },
    { type: 'line' },
    { type: 'text', content: `Supplier: ${purchase.supplierName}` },
    { type: 'line' },
    {
      type: 'table',
      headers: ['ITEM', 'QTY', 'COST', 'AMT'],
      rows: purchase.items.map((i) => [
        i.productName,
        `${i.quantity} ${i.unit}`,
        formatMoney(i.unitCost, symbol),
        formatMoney(i.total, symbol),
      ]),
      columnWidths: [40, 20, 20, 20],
      alignments: ['left', 'center', 'right', 'right'],
    },
    { type: 'line' },
    { type: 'text', content: `TOTAL:  ${formatMoney(purchase.total, symbol)}`, style: { align: 'right', bold: true, size: 2 } },
    { type: 'text', content: `Paid: ${formatMoney(purchase.amountPaid, symbol)}    Method: ${purchase.paymentMethod}` },
    { type: 'line' },
    { type: 'text', content: 'Stock Updated ✓', style: { align: 'center', bold: true } },
    { type: 'feed', lines: 2 },
    { type: 'cut' },
  ];
}

function buildPaySlipReceipt(payment: SalaryPaymentWithEmployee, business: BusinessInfo): ReceiptNode[] {
  const symbol = business.currencySymbol;
  return [
    { type: 'text', content: business.name.toUpperCase(), style: { align: 'center', bold: true, size: 2 } },
    { type: 'line' },
    { type: 'text', content: 'SALARY SLIP', style: { align: 'center', bold: true } },
    { type: 'text', content: payment.periodLabel, style: { align: 'center' } },
    { type: 'line' },
    { type: 'text', content: `Employee: ${payment.employee.name}` },
    ...(payment.employee.role ? [{ type: 'text', content: `Role: ${payment.employee.role}` } as ReceiptNode] : []),
    { type: 'line' },
    { type: 'columns', columns: [{ content: 'Base Salary:', width: 60 }, { content: formatMoney(payment.baseSalary, symbol), width: 40, align: 'right' }] },
    ...(payment.bonuses > 0
      ? [{ type: 'columns', columns: [{ content: 'Bonus:', width: 60 }, { content: `+${formatMoney(payment.bonuses, symbol)}`, width: 40, align: 'right' }] } as ReceiptNode]
      : []),
    ...(payment.deductions > 0
      ? [{ type: 'columns', columns: [{ content: 'Deduction:', width: 60 }, { content: `-${formatMoney(payment.deductions, symbol)}`, width: 40, align: 'right' }] } as ReceiptNode]
      : []),
    { type: 'line' },
    { type: 'text', content: `NET:  ${formatMoney(payment.netSalary, symbol)}`, style: { align: 'right', bold: true, size: 2 } },
    { type: 'text', content: `Payment: ${payment.paymentMethod}` },
    { type: 'text', content: `Date: ${format(payment.paymentDate, 'dd MMM yyyy')}` },
    ...footer(business),
  ];
}

export const PrinterService = {
  async isConnected(): Promise<boolean> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    return !!address;
  },

  async getSavedAddress(): Promise<string | null> {
    return getSetting(SETTINGS_KEYS.thermalPrinterAddress);
  },

  async scanDevices() {
    return thermalPrinter.scanForPrinters();
  },

  async printSaleReceipt(sale: SaleWithItems, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    if (!address) throw new Error('Printer not connected');

    const business = await getBusinessInfo();
    const content = sale.type === 'walkin' ? buildWalkinReceipt(sale, business) : buildB2BReceipt(sale, business);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printPurchaseReceipt(purchase: PurchaseWithItems, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    if (!address) throw new Error('Printer not connected');

    const business = await getBusinessInfo();
    const content = buildPurchaseReceipt(purchase, business);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printPaySlip(payment: SalaryPaymentWithEmployee, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    if (!address) throw new Error('Printer not connected');

    const business = await getBusinessInfo();
    const content = buildPaySlipReceipt(payment, business);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printTestPage(address: string, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const business = await getBusinessInfo();
    await thermalPrinter.printDocument(
      address,
      [
        { type: 'text', content: business.name, style: { align: 'center', bold: true, size: 2 } },
        { type: 'line' },
        { type: 'text', content: 'Test Print', style: { align: 'center' } },
        { type: 'text', content: 'If you can read this, your printer is connected correctly.', style: { align: 'center' } },
        { type: 'line' },
        { type: 'qr', content: 'https://zynmobile.app', size: 5, align: 'center' },
        { type: 'feed', lines: 2 },
        { type: 'cut' },
      ],
      paperWidthMm,
    );
  },
};
