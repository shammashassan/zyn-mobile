import * as thermalPrinter from '@/lib/thermal-printer';
import type { ReceiptNode, PaperWidthMm } from '@/lib/thermal-printer';
import { getSetting, getAllSettings, SETTINGS_KEYS } from '@/repositories/settings.repo';
import { getEffectiveQrCodeUrl } from '@/lib/qr-generator';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import * as FileSystem from 'expo-file-system/legacy';
import type { Sale, SaleItem, Purchase, PurchaseItem, SalaryPayment, Employee } from '@/db/schema';

export type SaleWithItems = Sale & { items: SaleItem[] };
export type PurchaseWithItems = Purchase & { items: PurchaseItem[] };
export type SalaryPaymentWithEmployee = SalaryPayment & { employee: Employee };

// ---------------------------------------------------------------------------
// Business info
// ---------------------------------------------------------------------------
interface BusinessInfo {
  name: string;
  address: string | null;
  phone: string | null;
  taxLabel: string | null;
  taxNumber: string | null;
  logoPath: string | null;
  receiptFooter: string | null;
  currencySymbol: string;
  settingsMap: Record<string, string | null>;
}

function sanitizeSymbolForPrinter(symbol: string): string {
  if (!symbol) return 'Rs. ';
  if (symbol === '₹') return 'Rs. ';
  if (/[^\x00-\x7F]/.test(symbol)) return 'Rs. ';
  return symbol.endsWith(' ') ? symbol : `${symbol} `;
}

async function getBusinessInfo(): Promise<BusinessInfo> {
  const rawSymbol = (await getSetting(SETTINGS_KEYS.currencySymbol)) || '₹';
  const settingsMap = await getAllSettings();
  return {
    name: settingsMap[SETTINGS_KEYS.businessName] || 'My Shop',
    address: settingsMap[SETTINGS_KEYS.address] || null,
    phone: settingsMap[SETTINGS_KEYS.phone] || null,
    taxLabel: settingsMap[SETTINGS_KEYS.taxLabel] || null,
    taxNumber: settingsMap[SETTINGS_KEYS.taxNumber] || null,
    logoPath: settingsMap[SETTINGS_KEYS.logoPath] || null,
    receiptFooter: settingsMap[SETTINGS_KEYS.receiptFooter] || 'Thank you! Visit again.',
    currencySymbol: sanitizeSymbolForPrinter(rawSymbol),
    settingsMap,
  };
}

// ---------------------------------------------------------------------------
// Paper-width layout configuration
// ---------------------------------------------------------------------------
interface ReceiptLayoutConfig {
  /** Total character width of the receipt line */
  lineWidth: number;
  /** Character width available for item name column */
  itemName: number;
  /** Character width for quantity column */
  qty: number;
  /** Character width for unit price column */
  price: number;
  /** Character width for amount/total column */
  amount: number;
  /** Character width for label side of a key-value row */
  labelWidth: number;
  /** Character width for value side of a key-value row */
  valueWidth: number;
}

const RECEIPT_LAYOUTS: Record<PaperWidthMm, ReceiptLayoutConfig> = {
  58: {
    lineWidth: 32,
    itemName: 14,
    qty: 5,
    price: 7,
    amount: 6,
    labelWidth: 16,
    valueWidth: 16,
  },
  80: {
    lineWidth: 48,
    itemName: 22,
    qty: 7,
    price: 9,
    amount: 10,
    labelWidth: 24,
    valueWidth: 24,
  },
};

// ---------------------------------------------------------------------------
// Reusable receipt helpers
// ---------------------------------------------------------------------------

/** Single-dash separator line */
function separator(layout: ReceiptLayoutConfig): ReceiptNode {
  return { type: 'line' };
}

/** Double separator (bold/equals style) — rendered as a single '=' line */
function doubleSeparator(layout: ReceiptLayoutConfig): ReceiptNode[] {
  return [{ type: 'line', style: 'equals' }];
}

/** Centred section title with no decorations */
function sectionTitle(title: string): ReceiptNode {
  return { type: 'text', content: title, style: { align: 'center', bold: true } };
}

/** Left-aligned label with right-aligned value in a columns node */
function keyValueRow(
  label: string,
  value: string,
  layout: ReceiptLayoutConfig,
): ReceiptNode {
  return {
    type: 'columns',
    columns: [
      { content: label, width: layout.labelWidth },
      { content: value, width: layout.valueWidth, align: 'right' },
    ],
  };
}

/** Money key-value row — same as keyValueRow but takes a number and formats it */
function moneyRow(
  label: string,
  amount: number,
  symbol: string,
  layout: ReceiptLayoutConfig,
  bold = false,
): ReceiptNode {
  const value = formatMoney(amount, symbol);
  if (bold) {
    return {
      type: 'columns',
      columns: [
        { content: label, width: layout.labelWidth, style: { bold: true } },
        { content: value, width: layout.valueWidth, align: 'right', style: { bold: true } },
      ],
    };
  }
  return keyValueRow(label, value, layout);
}

function formatSaleItems(
  items: { productName: string; quantity: number; unit: string; unitPrice: number; total: number }[],
  symbol: string,
  layout: ReceiptLayoutConfig,
): ReceiptNode[] {
  const nodes: ReceiptNode[] = [];
  
  if (layout.lineWidth === 32) {
    items.forEach(i => {
      let name = i.productName;
      if (name.length > 32) name = name.substring(0, 29) + '...';
      nodes.push({ type: 'text', content: name });
      
      const qtyStr = `${i.quantity}${i.unit ? ` ${i.unit}` : ''}`;
      const qtyPrice = `${qtyStr} x ${formatMoney(i.unitPrice, symbol)}`;
      const amount = formatMoney(i.total, symbol);
      
      nodes.push({
        type: 'columns',
        columns: [
          { content: qtyPrice, width: 18 },
          { content: amount, width: 14, align: 'right' }
        ]
      });
      nodes.push({ type: 'text', content: '' });
    });
    if (nodes.length > 0) nodes.pop(); // remove last empty line
  } else {
    nodes.push({
      type: 'table',
      headers: ['ITEM', 'QTY', 'PRICE', 'AMT'],
      rows: items.map(i => {
        let name = i.productName;
        if (name.length > 21) name = name.substring(0, 18) + '...';
        return [
          name,
          `${i.quantity}${i.unit ? ` ${i.unit}` : ''}`,
          formatMoney(i.unitPrice, symbol),
          formatMoney(i.total, symbol),
        ];
      }),
      columnWidths: [21, 7, 9, 11],
      alignments: ['left', 'right', 'right', 'right'],
    });
  }
  
  return nodes;
}

function formatPurchaseItems(
  items: { productName: string; quantity: number; unit: string; unitCost: number; total: number }[],
  symbol: string,
  layout: ReceiptLayoutConfig,
): ReceiptNode[] {
  const nodes: ReceiptNode[] = [];
  
  if (layout.lineWidth === 32) {
    items.forEach(i => {
      let name = i.productName;
      if (name.length > 32) name = name.substring(0, 29) + '...';
      nodes.push({ type: 'text', content: name });
      
      const qtyStr = `${i.quantity}${i.unit ? ` ${i.unit}` : ''}`;
      const qtyPrice = `${qtyStr} x ${formatMoney(i.unitCost, symbol)}`;
      const amount = formatMoney(i.total, symbol);
      
      nodes.push({
        type: 'columns',
        columns: [
          { content: qtyPrice, width: 18 },
          { content: amount, width: 14, align: 'right' }
        ]
      });
      nodes.push({ type: 'text', content: '' });
    });
    if (nodes.length > 0) nodes.pop();
  } else {
    nodes.push({
      type: 'table',
      headers: ['ITEM', 'QTY', 'COST', 'AMT'],
      rows: items.map(i => {
        let name = i.productName;
        if (name.length > 21) name = name.substring(0, 18) + '...';
        return [
          name,
          `${i.quantity}${i.unit ? ` ${i.unit}` : ''}`,
          formatMoney(i.unitCost, symbol),
          formatMoney(i.total, symbol),
        ];
      }),
      columnWidths: [21, 7, 9, 11],
      alignments: ['left', 'right', 'right', 'right'],
    });
  }
  
  return nodes;
}

/** Standard business header used by all receipt types */
function header(
  business: BusinessInfo,
  includeTax: boolean,
  _layout: ReceiptLayoutConfig,
): ReceiptNode[] {
  const nodes: ReceiptNode[] = [];
  
  if (business.logoPath) {
    nodes.push({ type: 'image', imagePath: business.logoPath, options: { align: 'center', widthPx: 200 } });
    nodes.push({ type: 'text', content: '' }); // Add padding after logo
  }

  nodes.push(
    { type: 'text', content: business.name.toUpperCase(), style: { align: 'center', bold: true, size: 2 } }
  );
  if (business.address) {
    nodes.push({ type: 'text', content: business.address, style: { align: 'center' } });
  }
  if (business.phone) {
    nodes.push({ type: 'text', content: `Tel: ${business.phone}`, style: { align: 'center' } });
  }
  if (business.taxNumber) {
    nodes.push({
      type: 'text',
      content: `${business.taxLabel ?? 'Tax'}: ${business.taxNumber}`,
      style: { align: 'center' },
    });
  }
  return nodes;
}

/** Standard receipt footer used by all receipt types */
async function receiptFooter(business: BusinessInfo, saleTotal?: number): Promise<ReceiptNode[]> {
  const nodes: ReceiptNode[] = [{ type: 'line' }];

  if (saleTotal !== undefined && saleTotal > 0) {
    const qrInfo = getEffectiveQrCodeUrl(business.settingsMap, saleTotal);
    if (qrInfo) {
      nodes.push({ type: 'text', content: 'SCAN TO PAY', style: { align: 'center', bold: true } });
      if (qrInfo.isImage) {
        // Static local image
        nodes.push({ type: 'image', imagePath: qrInfo.url, options: { align: 'center', widthPx: 160 } });
      } else {
        // Raw text (UPI URL) — printer generates QR natively
        nodes.push({ type: 'qr', content: qrInfo.url, size: 5, align: 'center' });
      }
      if (qrInfo.label) {
        nodes.push({ type: 'text', content: qrInfo.label, style: { align: 'center' } });
      }
      nodes.push({ type: 'line' });
    }
  }

  if (business.receiptFooter) {
    nodes.push({ type: 'text', content: business.receiptFooter, style: { align: 'center' } });
  }
  nodes.push({ type: 'line' }, { type: 'feed', lines: 2 }, { type: 'cut' });
  return nodes;
}

// ---------------------------------------------------------------------------
// Receipt builders
// ---------------------------------------------------------------------------

/**
 * Walk-in (retail) sale receipt
 *
 * Structure:
 *   COMPANY NAME / Address / Phone
 *   ────────────────────────────────
 *   SALE RECEIPT
 *   Date | Receipt #
 *   ────────────────────────────────
 *   ITEMS
 *   [table]
 *   ────────────────────────────────
 *   Subtotal / Discount / Tax
 *   ================================
 *   TOTAL
 *   ================================
 *   Payment | Received | Change
 *   ────────────────────────────────
 *   Footer
 */
async function buildWalkinReceipt(sale: SaleWithItems, business: BusinessInfo, layout: ReceiptLayoutConfig): Promise<ReceiptNode[]> {
  const symbol = business.currencySymbol;
  const nodes: ReceiptNode[] = [
    ...header(business, false, layout),
    separator(layout),
    sectionTitle('SALE RECEIPT'),
    { type: 'text', content: `Date: ${format(sale.createdAt, 'dd MMM yyyy  HH:mm')}` },
    { type: 'text', content: `Receipt#: ${sale.saleNumber}` },
    separator(layout),
    sectionTitle('ITEMS'),
    separator(layout),
    ...formatSaleItems(sale.items, symbol, layout),
  ];

  // Subtotal / Discount / Tax lines (only show when relevant)
  if (sale.discountAmount > 0 || sale.taxAmount > 0) {
    nodes.push(separator(layout));
    nodes.push(keyValueRow('Subtotal:', formatMoney(sale.subtotal, symbol), layout));
    if (sale.discountAmount > 0) {
      nodes.push(keyValueRow('Discount:', `-${formatMoney(sale.discountAmount, symbol)}`, layout));
    }
    if (sale.taxAmount > 0) {
      nodes.push(keyValueRow(`Tax (${sale.taxRate}%):`, `+${formatMoney(sale.taxAmount, symbol)}`, layout));
    }
    nodes.push(...doubleSeparator(layout));
  } else {
    nodes.push(...doubleSeparator(layout));
  }

  nodes.push(
    moneyRow('TOTAL:', sale.total, symbol, layout, true),
    ...doubleSeparator(layout),
    keyValueRow('Payment:', sale.paymentMethod, layout),
    keyValueRow('Received:', formatMoney(sale.amountPaid, symbol), layout),
    keyValueRow('Change:', formatMoney(sale.changeAmount, symbol), layout),
    ...(await receiptFooter(business, sale.total)),
  );

  return nodes;
}

/**
 * B2B invoice receipt (customer sale with credit/tax support)
 *
 * Structure:
 *   COMPANY NAME / Address / Phone / Tax#
 *   ────────────────────────────────
 *   INVOICE
 *   Invoice # | Date
 *   Customer
 *   ────────────────────────────────
 *   ITEMS
 *   [table]
 *   ────────────────────────────────
 *   Subtotal / Discount / Tax
 *   ================================
 *   TOTAL
 *   ================================
 *   Payment | Status
 *   ────────────────────────────────
 *   Footer
 */
async function buildB2BReceipt(sale: SaleWithItems, business: BusinessInfo, layout: ReceiptLayoutConfig): Promise<ReceiptNode[]> {
  const symbol = business.currencySymbol;
  const nodes: ReceiptNode[] = [
    ...header(business, true, layout),
    separator(layout),
    sectionTitle('INVOICE'),
    { type: 'text', content: `Invoice#: ${sale.saleNumber}`, style: { bold: true } },
    { type: 'text', content: `Date: ${format(sale.createdAt, 'dd MMM yyyy  HH:mm')}` },
    separator(layout),
    { type: 'text', content: `Customer: ${sale.customerName}` },
    separator(layout),
    sectionTitle('ITEMS'),
    separator(layout),
    ...formatSaleItems(sale.items, symbol, layout),
    separator(layout),
    keyValueRow('Subtotal:', formatMoney(sale.subtotal, symbol), layout),
  ];

  if (sale.discountAmount > 0) {
    nodes.push(keyValueRow('Discount:', `-${formatMoney(sale.discountAmount, symbol)}`, layout));
  }
  if (sale.taxAmount > 0) {
    nodes.push(
      keyValueRow(
        `${business.taxLabel ?? 'Tax'} (${sale.taxRate}%):`,
        `+${formatMoney(sale.taxAmount, symbol)}`,
        layout,
      ),
    );
  }

  nodes.push(
    ...doubleSeparator(layout),
    moneyRow('TOTAL:', sale.total, symbol, layout, true),
    ...doubleSeparator(layout),
    keyValueRow('Payment:', sale.paymentMethod, layout),
  );

  if (sale.paymentMethod !== 'credit') {
    nodes.push(
      keyValueRow('Received:', formatMoney(sale.amountPaid, symbol), layout),
      keyValueRow('Change:', formatMoney(sale.changeAmount, symbol), layout),
    );
  }

  nodes.push(
    separator(layout),
    sectionTitle(`STATUS: ${sale.status.toUpperCase()}`),
    ...(await receiptFooter(business, sale.total)),
  );

  return nodes;
}

/**
 * Purchase / stock receipt
 *
 * Structure:
 *   COMPANY NAME / Address / Phone
 *   ────────────────────────────────
 *   PURCHASE RECEIPT
 *   Purchase # | Date
 *   Supplier
 *   ────────────────────────────────
 *   ITEMS
 *   [table]
 *   ────────────────────────────────
 *   Subtotal / Discount / Tax
 *   ================================
 *   TOTAL
 *   ================================
 *   Paid | Method
 *   Stock Updated ✓
 *   ────────────────────────────────
 *   Footer
 */
async function buildPurchaseReceipt(purchase: PurchaseWithItems, business: BusinessInfo, layout: ReceiptLayoutConfig): Promise<ReceiptNode[]> {
  const symbol = business.currencySymbol;
  const nodes: ReceiptNode[] = [
    ...header(business, false, layout),
    separator(layout),
    sectionTitle('PURCHASE RECEIPT'),
    { type: 'text', content: `Purchase#: ${purchase.purchaseNumber}`, style: { bold: true } },
    { type: 'text', content: `Date: ${format(purchase.createdAt, 'dd MMM yyyy')}` },
    separator(layout),
    { type: 'text', content: `Supplier: ${purchase.supplierName}` },
    separator(layout),
    sectionTitle('ITEMS'),
    separator(layout),
    ...formatPurchaseItems(purchase.items, symbol, layout),
    keyValueRow('Subtotal:', formatMoney(purchase.subtotal, symbol), layout),
  ];

  if (purchase.discountAmount > 0) {
    nodes.push(keyValueRow('Discount:', `-${formatMoney(purchase.discountAmount, symbol)}`, layout));
  }
  if (purchase.taxAmount > 0) {
    nodes.push(keyValueRow('Tax:', `+${formatMoney(purchase.taxAmount, symbol)}`, layout));
  }

  nodes.push(
    ...doubleSeparator(layout),
    moneyRow('TOTAL:', purchase.total, symbol, layout, true),
    ...doubleSeparator(layout),
    keyValueRow('Paid:', formatMoney(purchase.amountPaid, symbol), layout),
    keyValueRow('Method:', purchase.paymentMethod, layout),
    separator(layout),
    sectionTitle('Stock Updated \u2713'),
    ...(await receiptFooter(business)),
  );

  return nodes;
}

/**
 * Salary payslip receipt
 *
 * Structure:
 *   COMPANY NAME / Address / Phone
 *   ────────────────────────────────
 *   SALARY SLIP
 *   Period
 *   ────────────────────────────────
 *   Employee | Role
 *   ────────────────────────────────
 *   Base Salary
 *   Bonus / Deduction
 *   ================================
 *   NET SALARY
 *   ================================
 *   Payment method | Date
 *   ────────────────────────────────
 *   Footer
 */
async function buildPaySlipReceipt(payment: SalaryPaymentWithEmployee, business: BusinessInfo, layout: ReceiptLayoutConfig): Promise<ReceiptNode[]> {
  const symbol = business.currencySymbol;
  const nodes: ReceiptNode[] = [
    ...header(business, false, layout),
    separator(layout),
    sectionTitle('SALARY SLIP'),
    { type: 'text', content: payment.periodLabel, style: { align: 'center' } },
    separator(layout),
    { type: 'text', content: `Employee: ${payment.employee.name}` },
  ];

  if (payment.employee.role) {
    nodes.push({ type: 'text', content: `Role: ${payment.employee.role}` });
  }

  nodes.push(
    separator(layout),
    keyValueRow('Base Salary:', formatMoney(payment.baseSalary, symbol), layout),
  );

  if (payment.bonuses > 0 || payment.deductions > 0) {
    nodes.push(separator(layout));
  }

  if (payment.bonuses > 0) {
    nodes.push(keyValueRow('Bonus:', `+${formatMoney(payment.bonuses, symbol)}`, layout));
  }
  if (payment.deductions > 0) {
    nodes.push(keyValueRow('Deduction:', `-${formatMoney(payment.deductions, symbol)}`, layout));
  }

  nodes.push(
    ...doubleSeparator(layout),
    moneyRow('NET:', payment.netSalary, symbol, layout, true),
    ...doubleSeparator(layout),
    keyValueRow('Payment:', payment.paymentMethod, layout),
    keyValueRow('Date:', format(payment.paymentDate, 'dd MMM yyyy'), layout),
    ...(await receiptFooter(business)),
  );

  return nodes;
}

// ---------------------------------------------------------------------------
// Public PrinterService
// ---------------------------------------------------------------------------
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
    const layout = RECEIPT_LAYOUTS[paperWidthMm];
    const content = sale.type === 'walkin'
        ? await buildWalkinReceipt(sale, business, layout)
        : await buildB2BReceipt(sale, business, layout);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printPurchaseReceipt(purchase: PurchaseWithItems, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    if (!address) throw new Error('Printer not connected');

    const business = await getBusinessInfo();
    const layout = RECEIPT_LAYOUTS[paperWidthMm];
    const content = await buildPurchaseReceipt(purchase, business, layout);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printPaySlip(payment: SalaryPaymentWithEmployee, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const address = await getSetting(SETTINGS_KEYS.thermalPrinterAddress);
    if (!address) throw new Error('Printer not connected');

    const business = await getBusinessInfo();
    const layout = RECEIPT_LAYOUTS[paperWidthMm];
    const content = await buildPaySlipReceipt(payment, business, layout);
    await thermalPrinter.printDocument(address, content, paperWidthMm);
  },

  async printTestPage(address: string, paperWidthMm: PaperWidthMm = 58): Promise<void> {
    const business = await getBusinessInfo();
    const layout = RECEIPT_LAYOUTS[paperWidthMm];
    await thermalPrinter.printDocument(
      address,
      [
        ...header(business, false, layout),
        separator(layout),
        sectionTitle('TEST PRINT'),
        separator(layout),
        { type: 'text', content: 'If you can read this, your printer is', style: { align: 'center' } },
        { type: 'text', content: 'connected correctly.', style: { align: 'center' } },
        separator(layout),
        keyValueRow('Paper width:', `${paperWidthMm}mm`, layout),
        keyValueRow('Line width:', `${layout.lineWidth} chars`, layout),
        separator(layout),
        { type: 'qr', content: 'https://zynmobile.app', size: 5, align: 'center' },
        ...(await receiptFooter(business)),
      ],
      paperWidthMm,
    );
  },
};
