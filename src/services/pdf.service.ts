import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { format } from 'date-fns';
import { getSetting, SETTINGS_KEYS } from '@/repositories/settings.repo';
import { formatMoney } from '@/lib/currency';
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
  currencySymbol: string;
}

async function getBusinessInfo(): Promise<BusinessInfo> {
  return {
    name: (await getSetting(SETTINGS_KEYS.businessName)) || 'My Shop',
    address: await getSetting(SETTINGS_KEYS.address),
    phone: await getSetting(SETTINGS_KEYS.phone),
    taxLabel: await getSetting(SETTINGS_KEYS.taxLabel),
    taxNumber: await getSetting(SETTINGS_KEYS.taxNumber),
    logoPath: await getSetting(SETTINGS_KEYS.logoPath),
    currencySymbol: (await getSetting(SETTINGS_KEYS.currencySymbol)) || '₹',
  };
}

const BASE_STYLES = `
  * { box-sizing: border-box; font-family: -apple-system, Helvetica, Arial, sans-serif; }
  body { margin: 0; padding: 32px; color: #0f172a; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 2px solid #2563eb; padding-bottom: 16px; }
  .logo { height: 56px; }
  .business-name { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
  .muted { color: #64748b; font-size: 13px; }
  .doc-title { text-align: right; }
  .doc-title h2 { margin: 0; font-size: 20px; color: #2563eb; }
  table { width: 100%; border-collapse: collapse; margin: 20px 0; }
  th { text-align: left; font-size: 12px; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; padding: 8px 4px; }
  td { padding: 10px 4px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
  .num { text-align: right; }
  .totals { width: 260px; margin-left: auto; margin-top: 12px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
  .totals .grand { font-size: 18px; font-weight: 700; border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 8px; }
  .footer { margin-top: 40px; text-align: center; color: #94a3b8; font-size: 12px; }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .badge.paid { background: #dcfce7; color: #16a34a; }
  .badge.credit { background: #fef3c7; color: #d97706; }
  .capitalize { text-transform: capitalize; }
  h3 { font-size: 14px; margin: 24px 0 8px; color: #334155; }
`;

function businessHeaderHtml(business: BusinessInfo, docTitle: string, docNumber: string): string {
  return `
    <div class="header">
      <div>
        ${business.logoPath ? `<img class="logo" src="${business.logoPath}" />` : ''}
        <p class="business-name">${business.name}</p>
        ${business.address ? `<p class="muted">${business.address}</p>` : ''}
        ${business.phone ? `<p class="muted">Tel: ${business.phone}</p>` : ''}
        ${business.taxNumber ? `<p class="muted">${business.taxLabel ?? 'Tax'}: ${business.taxNumber}</p>` : ''}
      </div>
      <div class="doc-title">
        <h2>${docTitle}</h2>
        <p class="muted">${docNumber}</p>
      </div>
    </div>
  `;
}

function buildSaleInvoiceHTML(sale: SaleWithItems, business: BusinessInfo): string {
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

  return `
    <html>
      <head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head>
      <body>
        ${businessHeaderHtml(business, 'INVOICE', sale.saleNumber)}
        <p class="muted">Date: ${format(sale.createdAt, 'dd MMM yyyy, h:mm a')}</p>
        <p><strong>Bill To:</strong> ${sale.customerName}</p>
        <table>
          <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div><span>Subtotal</span><span>${formatMoney(sale.subtotal, symbol)}</span></div>
          ${sale.discountAmount > 0 ? `<div><span>Discount</span><span>-${formatMoney(sale.discountAmount, symbol)}</span></div>` : ''}
          ${sale.taxAmount > 0 ? `<div><span>${business.taxLabel ?? 'Tax'} (${sale.taxRate}%)</span><span>${formatMoney(sale.taxAmount, symbol)}</span></div>` : ''}
          <div class="grand"><span>Total</span><span>${formatMoney(sale.total, symbol)}</span></div>
        </div>
        <p style="margin-top: 20px;">
          Payment: ${sale.paymentMethod}
          &nbsp;&nbsp;
          <span class="badge ${sale.status === 'credit' ? 'credit' : 'paid'}">${sale.status.toUpperCase()}</span>
        </p>
        <div class="footer">Generated by ZynMobile</div>
      </body>
    </html>
  `;
}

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

  return `
    <html>
      <head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head>
      <body>
        ${businessHeaderHtml(business, 'PURCHASE RECEIPT', purchase.purchaseNumber)}
        <p class="muted">Date: ${format(purchase.createdAt, 'dd MMM yyyy')}</p>
        <p><strong>Supplier:</strong> ${purchase.supplierName}</p>
        <table>
          <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit Cost</th><th class="num">Amount</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div><span>Subtotal</span><span>${formatMoney(purchase.subtotal, symbol)}</span></div>
          ${purchase.discountAmount > 0 ? `<div><span>Discount</span><span>-${formatMoney(purchase.discountAmount, symbol)}</span></div>` : ''}
          ${purchase.taxAmount > 0 ? `<div><span>Tax</span><span>${formatMoney(purchase.taxAmount, symbol)}</span></div>` : ''}
          <div class="grand"><span>Total</span><span>${formatMoney(purchase.total, symbol)}</span></div>
        </div>
        <p style="margin-top: 20px;">Paid: ${formatMoney(purchase.amountPaid, symbol)} &middot; Method: ${purchase.paymentMethod}</p>
        <div class="footer">Generated by ZynMobile</div>
      </body>
    </html>
  `;
}

export async function generateSalePDF(sale: SaleWithItems): Promise<string> {
  const business = await getBusinessInfo();
  const html = buildSaleInvoiceHTML(sale, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generatePurchasePDF(purchase: PurchaseWithItems): Promise<string> {
  const business = await getBusinessInfo();
  const html = buildPurchaseHTML(purchase, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

function buildPaySlipHTML(payment: SalaryPaymentWithEmployee, business: BusinessInfo): string {
  const symbol = business.currencySymbol;
  return `
    <html>
      <head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head>
      <body>
        ${businessHeaderHtml(business, 'SALARY SLIP', payment.periodLabel)}
        <p><strong>Employee:</strong> ${payment.employee.name}</p>
        ${payment.employee.role ? `<p class="muted">${payment.employee.role}</p>` : ''}
        <p class="muted">Payment Date: ${format(payment.paymentDate, 'dd MMM yyyy')}</p>
        <div class="totals" style="width: 320px;">
          <div><span>Base Salary</span><span>${formatMoney(payment.baseSalary, symbol)}</span></div>
          ${payment.bonuses > 0 ? `<div><span>Bonus</span><span>+${formatMoney(payment.bonuses, symbol)}</span></div>` : ''}
          ${payment.deductions > 0 ? `<div><span>Deduction</span><span>-${formatMoney(payment.deductions, symbol)}</span></div>` : ''}
          <div class="grand"><span>Net Salary</span><span>${formatMoney(payment.netSalary, symbol)}</span></div>
        </div>
        <p style="margin-top: 20px;">Payment method: ${payment.paymentMethod}</p>
        <div class="footer">Generated by ZynMobile</div>
      </body>
    </html>
  `;
}

export async function generatePaySlipPDF(payment: SalaryPaymentWithEmployee): Promise<string> {
  const business = await getBusinessInfo();
  const html = buildPaySlipHTML(payment, business);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

function buildStatementHTML(statement: Statement, business: BusinessInfo, label: 'Customer' | 'Supplier'): string {
  const symbol = business.currencySymbol;
  const rows = statement.rows
    .map(
      (r) => `
      <tr>
        <td>${format(r.date, 'dd MMM')}</td>
        <td>${r.ref}</td>
        <td class="num">${r.debit > 0 ? formatMoney(r.debit, symbol) : ''}</td>
        <td class="num">${r.credit > 0 ? formatMoney(r.credit, symbol) : ''}</td>
        <td class="num">${formatMoney(Math.abs(r.balance), symbol)}</td>
      </tr>`,
    )
    .join('');

  const closingLabel = statement.closingBalance >= 0 ? 'DR' : 'CR';

  return `
    <html>
      <head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head>
      <body>
        ${businessHeaderHtml(business, `${label.toUpperCase()} STATEMENT`, statement.partyName)}
        <p class="muted">Period: ${format(statement.periodFrom, 'dd MMM yyyy')} – ${format(statement.periodTo, 'dd MMM yyyy')}</p>
        <table>
          <thead>
            <tr><th>Date</th><th>Ref</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>${format(statement.periodFrom, 'dd MMM')}</td>
              <td>Opening</td><td class="num"></td><td class="num"></td>
              <td class="num">${formatMoney(Math.abs(statement.openingBalance), symbol)}</td>
            </tr>
            ${rows}
          </tbody>
        </table>
        <div class="totals">
          <div class="grand"><span>Closing Balance</span><span>${formatMoney(Math.abs(statement.closingBalance), symbol)} ${closingLabel}</span></div>
        </div>
        <div class="footer">Generated by ZynMobile</div>
      </body>
    </html>
  `;
}

export async function generateCustomerStatementPDF(statement: Statement): Promise<string> {
  const business = await getBusinessInfo();
  const html = buildStatementHTML(statement, business, 'Customer');
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateSupplierStatementPDF(statement: Statement): Promise<string> {
  const business = await getBusinessInfo();
  const html = buildStatementHTML(statement, business, 'Supplier');
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

function reportPeriodLine(from: number, to: number): string {
  return `${format(from, 'dd MMM yyyy')} – ${format(to, 'dd MMM yyyy')}`;
}

export async function generateSalesSummaryPDF(report: SalesSummaryReport): Promise<string> {
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;
  const html = `
    <html><head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head><body>
      ${businessHeaderHtml(business, 'SALES SUMMARY', reportPeriodLine(report.periodFrom, report.periodTo))}
      <div class="totals" style="width: 100%; margin: 0;">
        <div><span>Total Sales</span><span>${report.saleCount}</span></div>
        <div><span>Revenue</span><span>${formatMoney(report.revenue, symbol)}</span></div>
        <div><span>Discounts Given</span><span>${formatMoney(report.discounts, symbol)}</span></div>
        <div class="grand"><span>Tax Collected</span><span>${formatMoney(report.tax, symbol)}</span></div>
      </div>
      <h3>By Payment Method</h3>
      <table>
        <thead><tr><th>Method</th><th class="num">Count</th><th class="num">Total</th></tr></thead>
        <tbody>${report.byPaymentMethod
          .map((p) => `<tr><td class="capitalize">${p.method}</td><td class="num">${p.count}</td><td class="num">${formatMoney(p.total, symbol)}</td></tr>`)
          .join('')}</tbody>
      </table>
      <h3>By Sale Type</h3>
      <table>
        <thead><tr><th>Type</th><th class="num">Count</th><th class="num">Total</th></tr></thead>
        <tbody>${report.byType
          .map((t) => `<tr><td class="capitalize">${t.type}</td><td class="num">${t.count}</td><td class="num">${formatMoney(t.total, symbol)}</td></tr>`)
          .join('')}</tbody>
      </table>
      <div class="footer">Generated by ZynMobile</div>
    </body></html>
  `;
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateProfitLossPDF(report: ProfitLossReport): Promise<string> {
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;
  const html = `
    <html><head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head><body>
      ${businessHeaderHtml(business, 'PROFIT & LOSS', reportPeriodLine(report.periodFrom, report.periodTo))}
      <div class="totals" style="width: 100%; margin: 0;">
        <div><span>Revenue</span><span>${formatMoney(report.revenue, symbol)}</span></div>
        <div><span>Cost of Goods Sold</span><span>-${formatMoney(report.cogs, symbol)}</span></div>
        <div class="grand"><span>Gross Profit</span><span>${formatMoney(report.grossProfit, symbol)}</span></div>
        <div style="margin-top: 12px;"><span>Expenses</span><span>-${formatMoney(report.totalExpenses, symbol)}</span></div>
        <div class="grand"><span>Net Profit</span><span>${formatMoney(report.netProfit, symbol)}</span></div>
      </div>
      <div class="footer">Generated by ZynMobile</div>
    </body></html>
  `;
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateInventoryReportPDF(report: InventoryReport): Promise<string> {
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;
  const html = `
    <html><head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head><body>
      ${businessHeaderHtml(business, 'INVENTORY REPORT', format(Date.now(), 'dd MMM yyyy'))}
      <div class="totals" style="width: 100%; margin: 0;">
        <div><span>Active Products</span><span>${report.totalProducts}</span></div>
        <div><span>Stock Value (at cost)</span><span>${formatMoney(report.totalStockValueAtCost, symbol)}</span></div>
        <div class="grand"><span>Stock Value (at selling price)</span><span>${formatMoney(report.totalStockValueAtSelling, symbol)}</span></div>
      </div>
      <h3>Low Stock (${report.lowStockCount})</h3>
      <table>
        <thead><tr><th>Product</th><th class="num">Stock</th><th class="num">Alert Level</th></tr></thead>
        <tbody>${report.lowStockItems
          .map((i) => `<tr><td>${i.name}</td><td class="num">${i.stockQuantity} ${i.unit}</td><td class="num">${i.lowStockAlert}</td></tr>`)
          .join('')}</tbody>
      </table>
      <div class="footer">Generated by ZynMobile</div>
    </body></html>
  `;
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generateExpenseReportPDF(report: ExpenseReport): Promise<string> {
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;
  const html = `
    <html><head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head><body>
      ${businessHeaderHtml(business, 'EXPENSE REPORT', reportPeriodLine(report.periodFrom, report.periodTo))}
      <div class="totals" style="width: 100%; margin: 0;">
        <div class="grand"><span>Total Expenses</span><span>${formatMoney(report.total, symbol)}</span></div>
      </div>
      <h3>By Category</h3>
      <table>
        <thead><tr><th>Category</th><th class="num">Total</th></tr></thead>
        <tbody>${report.byCategory.map((c) => `<tr><td>${c.name}</td><td class="num">${formatMoney(c.total, symbol)}</td></tr>`).join('')}</tbody>
      </table>
      <div class="footer">Generated by ZynMobile</div>
    </body></html>
  `;
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function generatePayrollReportPDF(report: PayrollReport): Promise<string> {
  const business = await getBusinessInfo();
  const symbol = business.currencySymbol;
  const html = `
    <html><head><meta charset="utf-8" /><style>${BASE_STYLES}</style></head><body>
      ${businessHeaderHtml(business, 'PAYROLL SUMMARY', reportPeriodLine(report.periodFrom, report.periodTo))}
      <div class="totals" style="width: 100%; margin: 0;">
        <div class="grand"><span>Total Paid</span><span>${formatMoney(report.totalPaid, symbol)}</span></div>
      </div>
      <h3>By Employee</h3>
      <table>
        <thead><tr><th>Employee</th><th class="num">Payments</th><th class="num">Total</th></tr></thead>
        <tbody>${report.byEmployee
          .map((e) => `<tr><td>${e.name}</td><td class="num">${e.paymentCount}</td><td class="num">${formatMoney(e.total, symbol)}</td></tr>`)
          .join('')}</tbody>
      </table>
      <div class="footer">Generated by ZynMobile</div>
    </body></html>
  `;
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  return uri;
}

export async function sharePDF(uri: string, dialogTitle = 'Share Document'): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle });
  }
}
