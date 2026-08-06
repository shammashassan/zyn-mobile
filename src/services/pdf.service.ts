import { Platform, InteractionManager } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { format } from 'date-fns';
import { withLockSuppression } from '@/stores/appLockStore';
import { getSetting, getAllSettings, SETTINGS_KEYS } from '@/repositories/settings.repo';
import { formatMoney } from '@/lib/currency';
import { getEffectiveQrCodeUrl, generateQrSvgDataUrl } from '@/lib/qr-generator';
import type { SaleWithItems, PurchaseWithItems, SalaryPaymentWithEmployee } from './printer.service';
import type { Statement } from '@/repositories/statements.repo';
import type {
  SalesSummaryReport,
  ProfitLossReport,
  InventoryReport,
  ExpenseReport,
  PayrollReport,
} from '@/repositories/reports.repo';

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

/** Wait for any in-flight JS interactions (animations, gesture handlers) to settle
 *  before doing heavy work, so the UI thread stays responsive. */
function afterInteractions(): Promise<void> {
  return new Promise((resolve) => {
    InteractionManager.runAfterInteractions(resolve);
  });
}

async function loadLocalImageAsBase64(
  path: string | null,
  fallbackPrefix?: 'logo_' | 'qr_'
): Promise<string | null> {
  if (!path && !fallbackPrefix) return null;
  if (path && (path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://'))) {
    return path;
  }
  try {
    let safePath = path ? (path.startsWith('file://') ? path : `file://${path}`) : '';
    let exists = false;

    if (safePath) {
      const info = await FileSystem.getInfoAsync(safePath);
      exists = info.exists;
    }

    if (!exists && fallbackPrefix) {
      const logoDir = `${FileSystem.documentDirectory ?? ''}business/`;
      const files = await FileSystem.readDirectoryAsync(logoDir).catch(() => [] as string[]);
      const matchingFile = files.find((f) => f.startsWith(fallbackPrefix));
      if (matchingFile) {
        safePath = `${logoDir}${matchingFile}`;
        const info = await FileSystem.getInfoAsync(safePath);
        exists = info.exists;
      }
    }

    if (!exists || !safePath) return null;

    const ext = safePath.split('.').pop()?.split('?')[0]?.toLowerCase();
    const mime =
      ext === 'png' ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
      : ext === 'svg' ? 'image/svg+xml'
      : ext === 'webp' ? 'image/webp'
      : 'image/jpeg';

    const b64 = await FileSystem.readAsStringAsync(safePath, { encoding: FileSystem.EncodingType.Base64 });
    return `data:${mime};base64,${b64}`;
  } catch (err) {
    console.warn('Failed to load local image for PDF:', err);
    return null;
  }
}

async function getBusinessInfo(): Promise<BusinessInfo> {
  const logoPath = await getSetting(SETTINGS_KEYS.logoPath);
  const qrImagePath = await getSetting(SETTINGS_KEYS.qrCodeImagePath);

  // Avoid using the QR code image as company logo if logoPath equals qrImagePath
  const effectiveLogoPath = logoPath && logoPath === qrImagePath ? null : logoPath;
  const base64Logo = await loadLocalImageAsBase64(effectiveLogoPath, 'logo_');
  const settingsMap = await getAllSettings();

  return {
    name: (await getSetting(SETTINGS_KEYS.businessName)) || 'My Shop',
    address: await getSetting(SETTINGS_KEYS.address),
    phone: await getSetting(SETTINGS_KEYS.phone),
    taxLabel: await getSetting(SETTINGS_KEYS.taxLabel),
    taxNumber: await getSetting(SETTINGS_KEYS.taxNumber),
    logoPath: base64Logo,
    receiptFooter: await getSetting(SETTINGS_KEYS.receiptFooter),
    currencySymbol: (await getSetting(SETTINGS_KEYS.currencySymbol)) || '₹',
    settingsMap,
  };
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const BASE_STYLES = `
  /* Reset & base */
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: 'Inter', -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif;
    font-size: 13.5px;
    color: #334155;
    background: #ffffff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    line-height: 1.5;
  }
  body {
    padding: 48px 56px 80px;
  }
  .page-content {
    display: block;
  }

  /* Header */
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 32px;
    padding-bottom: 24px;
    border-bottom: 2px solid #e2e8f0;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 18px;
    flex: 1;
  }
  .logo {
    height: 60px;
    max-width: 130px;
    object-fit: contain;
    display: block;
  }
  .business-details {
    display: flex;
    flex-direction: column;
  }
  .business-name {
    font-size: 24px;
    font-weight: 800;
    margin: 0 0 6px;
    color: #0f172a;
    letter-spacing: -0.5px;
  }
  .muted { color: #64748b; font-size: 13px; margin: 2px 0; }
  .doc-title { text-align: right; min-width: 180px; }
  .doc-title h2 {
    margin: 0 0 4px;
    font-size: 28px;
    font-weight: 800;
    color: #1e293b;
    letter-spacing: -0.5px;
    text-transform: uppercase;
  }
  .doc-title .doc-number {
    font-size: 14px;
    color: #64748b;
    font-weight: 500;
  }

  /* Meta row (date, bill-to, etc.) */
  .meta {
    margin-bottom: 32px;
    background: #f8fafc;
    border-radius: 8px;
    padding: 16px 20px;
    border: 1px solid #e2e8f0;
  }
  .meta p { margin: 4px 0; font-size: 13.5px; }
  .meta strong { color: #0f172a; }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 24px;
    page-break-inside: auto;
  }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; page-break-after: auto; }
  th {
    text-align: left;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #64748b;
    border-bottom: 1px solid #cbd5e1;
    padding: 12px 10px;
  }
  td {
    padding: 14px 10px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 14px;
    vertical-align: middle;
    color: #1e293b;
  }
  tbody tr:nth-child(even) { background-color: #f8fafc; }
  tbody tr:last-child td { border-bottom: 1px solid #cbd5e1; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .capitalize { text-transform: capitalize; }

  /* Totals block */
  .totals-container {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }
  .totals {
    width: 320px;
    page-break-inside: avoid;
    background: #f8fafc;
    border-radius: 8px;
    padding: 16px;
    border: 1px solid #e2e8f0;
  }
  .totals div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;
    font-size: 14px;
  }
  .totals .grand {
    font-size: 18px;
    font-weight: 700;
    border-top: 1px solid #cbd5e1;
    margin-top: 10px;
    padding-top: 12px;
    color: #0f172a;
  }
  .totals .discount span:last-child { color: #dc2626; font-weight: 500; }
  .totals .tax span:last-child { color: #0284c7; font-weight: 500; }

  /* Payment info */
  .payment-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 24px;
    font-size: 14px;
    font-weight: 500;
    color: #334155;
    page-break-inside: avoid;
  }

  /* Badges */
  .badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .badge.paid { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
  .badge.credit { background: #fef9c3; color: #b45309; border: 1px solid #fef08a; }
  .badge.partial { background: #d1fae5; color: #047857; border: 1px solid #a7f3d0; }

  /* Section headers */
  h3 {
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #475569;
    margin: 32px 0 12px;
    padding-bottom: 8px;
    border-bottom: 2px solid #e2e8f0;
  }

  /* Footer */
  .doc-footer {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 12px 56px;
    border-top: 1px solid #e2e8f0;
    text-align: center;
    color: #94a3b8;
    font-size: 11px;
    background: #ffffff;
  }
  .receipt-footer {
    margin-top: 16px;
    font-style: italic;
    color: #64748b;
    font-size: 13px;
    text-align: center;
  }

  /* Print media */
  @media print {
    body { padding: 32px 32px 72px; }
    .no-print { display: none !important; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    .totals-container, .totals { page-break-inside: avoid; }
    .doc-footer {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
    }
  }
`;

// ---------------------------------------------------------------------------
// Header HTML builder
// ---------------------------------------------------------------------------
function businessHeaderHtml(business: BusinessInfo, docTitle: string, docNumber: string): string {
  const logoHtml = business.logoPath
    ? `<img class="logo" src="${business.logoPath}" alt="Logo" />`
    : '';
  const addressHtml = business.address ? `<p class="muted">${business.address}</p>` : '';
  const phoneHtml = business.phone ? `<p class="muted">Tel: ${business.phone}</p>` : '';
  const taxHtml =
    business.taxNumber
      ? `<p class="muted">${business.taxLabel ?? 'Tax'}: ${business.taxNumber}</p>`
      : '';

  return `
    <div class="header">
      <div class="header-left">
        ${logoHtml}
        <div class="business-details">
          <p class="business-name">${business.name}</p>
          ${addressHtml}
          ${phoneHtml}
          ${taxHtml}
        </div>
      </div>
      <div class="doc-title">
        <h2>${docTitle}</h2>
        <p class="doc-number">${docNumber}</p>
      </div>
    </div>
  `;
}

function receiptFooterHtml(business: BusinessInfo): string {
  if (!business.receiptFooter) return '';
  return `<p class="receipt-footer">${business.receiptFooter}</p>`;
}

function pageShell(styles: string, body: string): string {
  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>${styles}</style>
      </head>
      <body><div class="page-content">${body}</div></body>
    </html>
  `;
}

// ---------------------------------------------------------------------------
// Sale invoice
// ---------------------------------------------------------------------------
async function buildSaleInvoiceHTML(sale: SaleWithItems, business: BusinessInfo): Promise<string> {
  const symbol = business.currencySymbol;
  const rows = sale.items
    .map(
      (i) => `
      <tr>
        <td>${i.productName}</td>
        <td class="num">${i.quantity} ${i.unit}</td>
        <td class="num">${formatMoney(i.unitPrice, symbol)}</td>
        <td class="num">${formatMoney(i.total, symbol)}</td>
      </tr>`,
    )
    .join('');

  const discountRow =
    sale.discountAmount > 0
      ? `<div class="discount"><span>Discount</span><span>-${formatMoney(sale.discountAmount, symbol)}</span></div>`
      : '';
  const taxRow =
    sale.taxAmount > 0
      ? `<div class="tax"><span>${business.taxLabel ?? 'Tax'} (${sale.taxRate}%)</span><span>+${formatMoney(sale.taxAmount, symbol)}</span></div>`
      : '';
  const statusBadgeClass =
    sale.status === 'credit' ? 'credit' : sale.status === 'partial' ? 'partial' : 'paid';

  const qrInfo = getEffectiveQrCodeUrl(business.settingsMap, sale.total);
  let qrSrc = qrInfo?.url ?? null;
  if (qrInfo) {
    if (!qrInfo.isImage) {
      // Raw UPI URL — generate SVG data URI locally
      qrSrc = generateQrSvgDataUrl(qrInfo.url);
    } else if (qrSrc && !qrSrc.startsWith('data:') && !qrSrc.startsWith('http')) {
      // Local static image file
      const filename = qrSrc.split('/').pop() ?? '';
      const pathToLoad = filename.startsWith('logo_') ? null : qrSrc;
      qrSrc = await loadLocalImageAsBase64(pathToLoad, 'qr_');
    }
  }

  const qrHtml = qrSrc
    ? `<div style="text-align: center; margin-top: 20px; page-break-inside: avoid;">
        <p style="font-size: 11px; font-weight: 700; letter-spacing: 0.5px; color: #475569; margin-bottom: 6px; text-transform: uppercase;">Scan to Pay</p>
        <img src="${qrSrc}" style="width: 120px; height: 120px; border-radius: 8px; border: 1px solid #cbd5e1; padding: 4px; background: #fff;" />
        ${qrInfo?.label ? `<p style="font-size: 11px; font-weight: 600; color: #64748b; margin-top: 4px; font-family: monospace;">${qrInfo.label}</p>` : ''}
      </div>`
    : '';

  const generatedOn = format(new Date(), 'dd MMM yyyy, h:mm a');

  const body = `
    ${businessHeaderHtml(business, 'INVOICE', sale.saleNumber)}
    <div class="meta">
      <p class="muted">Date: ${format(sale.createdAt, 'dd MMM yyyy, h:mm a')}</p>
      <p><strong>Bill To:</strong> ${sale.customerName}</p>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals-container">
      <div class="totals">
      <div><span>Subtotal</span><span>${formatMoney(sale.subtotal, symbol)}</span></div>
      ${discountRow}
      ${taxRow}
      <div class="grand"><span>Total</span><span>${formatMoney(sale.total, symbol)}</span></div>
      </div>
    </div>
    <div class="payment-row">
      <span>Payment: ${sale.paymentMethod}</span>
      <span class="badge ${statusBadgeClass}">${sale.status}</span>
    </div>
    ${qrHtml}
    ${receiptFooterHtml(business)}
    <div class="doc-footer">Generated by ZynMobile · ${generatedOn}</div>
  `;

  return pageShell(BASE_STYLES, body);
}

// ---------------------------------------------------------------------------
// Purchase receipt
// ---------------------------------------------------------------------------
function buildPurchaseHTML(purchase: PurchaseWithItems, business: BusinessInfo): string {
  const symbol = business.currencySymbol;
  const rows = purchase.items
    .map(
      (i) => `
      <tr>
        <td>${i.productName}</td>
        <td class="num">${i.quantity} ${i.unit}</td>
        <td class="num">${formatMoney(i.unitCost, symbol)}</td>
        <td class="num">${formatMoney(i.total, symbol)}</td>
      </tr>`,
    )
    .join('');

  const discountRow =
    purchase.discountAmount > 0
      ? `<div class="discount"><span>Discount</span><span>-${formatMoney(purchase.discountAmount, symbol)}</span></div>`
      : '';
  const taxRow =
    purchase.taxAmount > 0
      ? `<div class="tax"><span>Tax</span><span>+${formatMoney(purchase.taxAmount, symbol)}</span></div>`
      : '';

  const generatedOn = format(new Date(), 'dd MMM yyyy, h:mm a');

  const body = `
    ${businessHeaderHtml(business, 'PURCHASE RECEIPT', purchase.purchaseNumber)}
    <div class="meta">
      <p class="muted">Date: ${format(purchase.createdAt, 'dd MMM yyyy')}</p>
      <p><strong>Supplier:</strong> ${purchase.supplierName}</p>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Qty</th>
          <th class="num">Unit Cost</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals-container">
      <div class="totals">
      <div><span>Subtotal</span><span>${formatMoney(purchase.subtotal, symbol)}</span></div>
      ${discountRow}
      ${taxRow}
      <div class="grand"><span>Total</span><span>${formatMoney(purchase.total, symbol)}</span></div>
      </div>
    </div>
    <div class="payment-row">
      <span>Paid: ${formatMoney(purchase.amountPaid, symbol)}</span>
      &middot;
      <span>Method: ${purchase.paymentMethod}</span>
      </div>
    </div>
    <div class="doc-footer">Generated by ZynMobile · ${generatedOn}</div>
  `;

  return pageShell(BASE_STYLES, body);
}

// ---------------------------------------------------------------------------
// Payslip
// ---------------------------------------------------------------------------
function buildPaySlipHTML(payment: SalaryPaymentWithEmployee, business: BusinessInfo): string {
  const symbol = business.currencySymbol;
  const bonusRow =
    payment.bonuses > 0
      ? `<div><span>Bonus</span><span>+${formatMoney(payment.bonuses, symbol)}</span></div>`
      : '';
  const deductionRow =
    payment.deductions > 0
      ? `<div class="discount"><span>Deduction</span><span>-${formatMoney(payment.deductions, symbol)}</span></div>`
      : '';

  const generatedOn = format(new Date(), 'dd MMM yyyy, h:mm a');

  const body = `
    ${businessHeaderHtml(business, 'SALARY SLIP', payment.periodLabel)}
    <div class="meta">
      <p><strong>Employee:</strong> ${payment.employee.name}</p>
      ${payment.employee.role ? `<p class="muted">${payment.employee.role}</p>` : ''}
      <p class="muted">Payment Date: ${format(payment.paymentDate, 'dd MMM yyyy')}</p>
    </div>
    <div class="totals" style="width: 320px;">
      <div><span>Base Salary</span><span>${formatMoney(payment.baseSalary, symbol)}</span></div>
      ${bonusRow}
      ${deductionRow}
      <div class="grand"><span>Net Salary</span><span>${formatMoney(payment.netSalary, symbol)}</span></div>
      </div>
    </div>
    <p style="margin-top: 20px; font-size: 13.5px;">Payment method: ${payment.paymentMethod}</p>
    <div class="doc-footer">Generated by ZynMobile · ${generatedOn}</div>
  `;

  return pageShell(BASE_STYLES, body);
}

// ---------------------------------------------------------------------------
// Statement
// ---------------------------------------------------------------------------
function buildStatementHTML(statement: Statement, business: BusinessInfo, label: 'Customer' | 'Supplier'): string {
  const symbol = business.currencySymbol;
  const rows = statement.rows
    .map(
      (r) => `
      <tr>
        <td>${format(r.date, 'dd MMM')}</td>
        <td>${r.ref}</td>
        <td class="num">${r.debit > 0 ? formatMoney(r.debit, symbol) : '—'}</td>
        <td class="num">${r.credit > 0 ? formatMoney(r.credit, symbol) : '—'}</td>
        <td class="num">${formatMoney(Math.abs(r.balance), symbol)}</td>
      </tr>`,
    )
    .join('');

  const closingLabel = statement.closingBalance >= 0 ? 'DR' : 'CR';

  const body = `
    ${businessHeaderHtml(business, `${label.toUpperCase()} STATEMENT`, statement.partyName)}
    <p class="muted">Period: ${format(statement.periodFrom, 'dd MMM yyyy')} – ${format(statement.periodTo, 'dd MMM yyyy')}</p>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Reference</th>
          <th class="num">Debit</th>
          <th class="num">Credit</th>
          <th class="num">Balance</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${format(statement.periodFrom, 'dd MMM')}</td>
          <td>Opening Balance</td>
          <td class="num">—</td>
          <td class="num">—</td>
          <td class="num">${formatMoney(Math.abs(statement.openingBalance), symbol)}</td>
        </tr>
        ${rows}
      </tbody>
    </table>
    <div class="totals-container">
      <div class="totals">
      <div class="grand">
        <span>Closing Balance</span>
        <span>${formatMoney(Math.abs(statement.closingBalance), symbol)} ${closingLabel}</span>
      </div>
      </div>
    </div>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  return pageShell(BASE_STYLES, body);
}

// ---------------------------------------------------------------------------
// Report builders
// ---------------------------------------------------------------------------
function reportPeriodLine(from: number, to: number): string {
  return `${format(from, 'dd MMM yyyy')} – ${format(to, 'dd MMM yyyy')}`;
}

// ---------------------------------------------------------------------------
// Exported generators
// ---------------------------------------------------------------------------
export async function generateSalePDF(sale: SaleWithItems): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const html = await buildSaleInvoiceHTML(sale, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generatePurchasePDF(purchase: PurchaseWithItems): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const html = buildPurchaseHTML(purchase, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generatePaySlipPDF(payment: SalaryPaymentWithEmployee): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const html = buildPaySlipHTML(payment, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateCustomerStatementPDF(statement: Statement): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const html = buildStatementHTML(statement, business, 'Customer');
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateSupplierStatementPDF(statement: Statement): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const html = buildStatementHTML(statement, business, 'Supplier');
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateSalesSummaryPDF(report: SalesSummaryReport): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;

  const body = `
    ${businessHeaderHtml(business, 'SALES SUMMARY', reportPeriodLine(report.periodFrom, report.periodTo))}
    <div class="totals" style="width: 100%; margin: 0 0 24px;">
      <div><span>Total Sales</span><span>${report.saleCount}</span></div>
      <div><span>Revenue</span><span>${formatMoney(report.revenue, symbol)}</span></div>
      <div class="discount"><span>Discounts Given</span><span>-${formatMoney(report.discounts, symbol)}</span></div>
      <div class="tax grand"><span>Tax Collected</span><span>${formatMoney(report.tax, symbol)}</span></div>
      </div>
    </div>
    <h3>By Payment Method</h3>
    <table>
      <thead><tr><th>Method</th><th class="num">Count</th><th class="num">Total</th></tr></thead>
      <tbody>${report.byPaymentMethod
        .map(
          (p) =>
            `<tr><td class="capitalize">${p.method}</td><td class="num">${p.count}</td><td class="num">${formatMoney(p.total, symbol)}</td></tr>`,
        )
        .join('')}</tbody>
    </table>
    <h3>By Sale Type</h3>
    <table>
      <thead><tr><th>Type</th><th class="num">Count</th><th class="num">Total</th></tr></thead>
      <tbody>${report.byType
        .map(
          (t) =>
            `<tr><td class="capitalize">${t.type}</td><td class="num">${t.count}</td><td class="num">${formatMoney(t.total, symbol)}</td></tr>`,
        )
        .join('')}</tbody>
    </table>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  const { uri } = await Print.printToFileAsync({ html: pageShell(BASE_STYLES, body), base64: false });
  return uri;
}

export async function generateProfitLossPDF(report: ProfitLossReport): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;

  const body = `
    ${businessHeaderHtml(business, 'PROFIT & LOSS', reportPeriodLine(report.periodFrom, report.periodTo))}
    <div class="totals" style="width: 100%; margin: 0;">
      <div><span>Revenue</span><span>${formatMoney(report.revenue, symbol)}</span></div>
      <div class="discount"><span>Cost of Goods Sold</span><span>-${formatMoney(report.cogs, symbol)}</span></div>
      <div class="grand"><span>Gross Profit</span><span>${formatMoney(report.grossProfit, symbol)}</span></div>
      <div class="discount" style="margin-top:12px;"><span>Expenses</span><span>-${formatMoney(report.totalExpenses, symbol)}</span></div>
      <div class="grand"><span>Net Profit</span><span>${formatMoney(report.netProfit, symbol)}</span></div>
      </div>
    </div>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  const { uri } = await Print.printToFileAsync({ html: pageShell(BASE_STYLES, body), base64: false });
  return uri;
}

export async function generateInventoryReportPDF(report: InventoryReport): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;

  const body = `
    ${businessHeaderHtml(business, 'INVENTORY REPORT', format(Date.now(), 'dd MMM yyyy'))}
    <div class="totals" style="width: 100%; margin: 0 0 24px;">
      <div><span>Active Products</span><span>${report.totalProducts}</span></div>
      <div><span>Stock Value (at cost)</span><span>${formatMoney(report.totalStockValueAtCost, symbol)}</span></div>
      <div class="grand"><span>Stock Value (at selling price)</span><span>${formatMoney(report.totalStockValueAtSelling, symbol)}</span></div>
      </div>
    </div>
    <h3>Low Stock (${report.lowStockCount})</h3>
    <table>
      <thead><tr><th>Product</th><th class="num">Stock</th><th class="num">Alert Level</th></tr></thead>
      <tbody>${report.lowStockItems
        .map(
          (i) =>
            `<tr><td>${i.name}</td><td class="num">${i.stockQuantity} ${i.unit}</td><td class="num">${i.lowStockAlert}</td></tr>`,
        )
        .join('')}</tbody>
    </table>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  const { uri } = await Print.printToFileAsync({ html: pageShell(BASE_STYLES, body), base64: false });
  return uri;
}

export async function generateExpenseReportPDF(report: ExpenseReport): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;

  const body = `
    ${businessHeaderHtml(business, 'EXPENSE REPORT', reportPeriodLine(report.periodFrom, report.periodTo))}
    <div class="totals" style="width: 100%; margin: 0 0 24px;">
      <div class="grand"><span>Total Expenses</span><span>${formatMoney(report.total, symbol)}</span></div>
      </div>
    </div>
    <h3>By Category</h3>
    <table>
      <thead><tr><th>Category</th><th class="num">Total</th></tr></thead>
      <tbody>${report.byCategory
        .map((c) => `<tr><td>${c.name}</td><td class="num">${formatMoney(c.total, symbol)}</td></tr>`)
        .join('')}</tbody>
    </table>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  const { uri } = await Print.printToFileAsync({ html: pageShell(BASE_STYLES, body), base64: false });
  return uri;
}

export async function generatePayrollReportPDF(report: PayrollReport): Promise<string> {
  await afterInteractions();
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;

  const body = `
    ${businessHeaderHtml(business, 'PAYROLL SUMMARY', reportPeriodLine(report.periodFrom, report.periodTo))}
    <div class="totals" style="width: 100%; margin: 0 0 24px;">
      <div class="grand"><span>Total Paid</span><span>${formatMoney(report.totalPaid, symbol)}</span></div>
      </div>
    </div>
    <h3>By Employee</h3>
    <table>
      <thead><tr><th>Employee</th><th class="num">Payments</th><th class="num">Total</th></tr></thead>
      <tbody>${report.byEmployee
        .map(
          (e) =>
            `<tr><td>${e.name}</td><td class="num">${e.paymentCount}</td><td class="num">${formatMoney(e.total, symbol)}</td></tr>`,
        )
        .join('')}</tbody>
    </table>
    <div class="doc-footer">Generated by ZynMobile · ${format(new Date(), 'dd MMM yyyy, h:mm a')}</div>
  `;

  const { uri } = await Print.printToFileAsync({ html: pageShell(BASE_STYLES, body), base64: false });
  return uri;
}

export async function sharePDF(uri: string, dialogTitle = 'Share Document'): Promise<void> {
  await afterInteractions();
  if (await Sharing.isAvailableAsync()) {
    await withLockSuppression(() => Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle }));
  }
}

export async function viewPDF(uri: string): Promise<void> {
  await afterInteractions();
  if (Platform.OS === 'android') {
    try {
      const contentUri = await FileSystem.getContentUriAsync(uri);
      await withLockSuppression(() => IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1,
        type: 'application/pdf',
      }));
    } catch (err) {
      console.warn('Failed to view PDF on Android:', err);
      // Fallback to sharing if no viewer found
      await sharePDF(uri, 'View Document');
    }
  } else {
    if (await Sharing.isAvailableAsync()) {
      await withLockSuppression(() => Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' }));
    }
  }
}
