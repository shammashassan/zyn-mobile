/**
 * qr-generator.ts
 * Helper utility for UPI URL generation and local QR code generation.
 * Uses qrcode-generator (bundled with react-native-qrcode-svg) for offline,
 * instant QR generation — no external API calls required.
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const qrcodegen = require('qrcode-generator') as (typeNumber: number, errorCorrectionLevel: string) => {
  addData(data: string): void;
  make(): void;
  createSvgTag(cellSize?: number, margin?: number): string;
};

export function buildUpiUrl(params: {
  upiId: string;
  payeeName?: string;
  amount?: number;
  currency?: string;
}): string {
  const { upiId, payeeName = '', amount, currency = 'INR' } = params;
  const cleanUpi = upiId.trim();
  let url = `upi://pay?pa=${encodeURIComponent(cleanUpi)}`;
  if (payeeName && payeeName.trim()) {
    url += `&pn=${encodeURIComponent(payeeName.trim())}`;
  }
  if (amount && amount > 0) {
    url += `&am=${amount.toFixed(2)}`;
  }
  url += `&cu=${encodeURIComponent(currency)}`;
  return url;
}

/**
 * Generates a QR code as an inline SVG data URI using qrcode-generator.
 * Works fully offline — no network requests.
 */
export function generateQrSvgDataUrl(text: string): string {
  try {
    const qr = qrcodegen(0, 'M');
    qr.addData(text);
    qr.make();
    // createSvgTag: cellSize=4px, margin=4 cells
    const svgString = qr.createSvgTag(4, 4);
    // Encode as base64 data URI so it works in both <img> tags and file writes
    const encoded = encodeURIComponent(svgString);
    return `data:image/svg+xml,${encoded}`;
  } catch {
    return '';
  }
}

export interface QrConfig {
  mode: 'off' | 'static' | 'upi';
  staticImagePath: string | null;
  upiId: string | null;
  payeeName: string | null;
}

export function parseQrConfig(settingsMap: Record<string, string | null>): QrConfig {
  const mode = (settingsMap['qr_code_mode'] as QrConfig['mode']) || 'off';
  return {
    mode: mode === 'static' || mode === 'upi' ? mode : 'off',
    staticImagePath: settingsMap['qr_code_image_path'] || null,
    upiId: settingsMap['qr_code_upi_id'] || null,
    payeeName: settingsMap['qr_code_payee_name'] || null,
  };
}

/**
 * Returns the effective QR code info for rendering on receipts / checkout.
 *
 * For `static` mode: url = local file path, isImage = true
 * For `upi` mode:   url = raw upi://pay?... string, isImage = false
 *                   → PDF:     call generateQrSvgDataUrl(url) to get a data URI
 *                   → Thermal: use { type: 'qr', content: url } node
 *                   → UI:      pass url as value to <QRCode> component
 */
export function getEffectiveQrCodeUrl(settingsMap: Record<string, string | null>, amount?: number): {
  url: string;
  isImage: boolean;
  label?: string;
} | null {
  const config = parseQrConfig(settingsMap);
  if (config.mode === 'off') return null;

  if (config.mode === 'static' && config.staticImagePath) {
    return {
      url: config.staticImagePath,
      isImage: true,
    };
  }

  if (config.mode === 'upi' && config.upiId) {
    const upiString = buildUpiUrl({
      upiId: config.upiId,
      payeeName: config.payeeName || undefined,
      amount: amount && amount > 0 ? amount : undefined,
    });
    return {
      // Return the raw UPI URL — callers generate QR locally
      url: upiString,
      isImage: false,
      label: config.upiId,
    };
  }

  return null;
}
