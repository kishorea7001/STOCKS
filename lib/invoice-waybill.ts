export type InvoiceDocumentType = 'INVOICE' | 'WAYBILL';
export type TaxMode = 'CGST_SGST' | 'IGST';

export interface InvoiceCatalogItem {
  id: string;
  sku?: string;
  name: string;
  category: string;
  unit: string;
  availableStock: number;
  unitPrice: number;
}

export interface InvoiceSeedDispatch {
  productId?: string;
  sku?: string;
  name: string;
  qty: number;
  timestamp?: string;
}

export interface InvoiceLineItem {
  id: string;
  productId?: string;
  sku: string;
  name: string;
  hsn: string;
  qty: number;
  unit: string;
  unitPrice: number;
  gstRate: number;
}

export interface SellerProfile {
  sellerName: string;
  sellerMobile: string;
  sellerGstin: string;
  sellerPan: string;
  sellerAddress: string;
  dispatchFrom: string;
  bankAccountName: string;
  bankIfsc: string;
  bankAccountNo: string;
  bankName: string;
}

export interface InvoiceDraft {
  docType: InvoiceDocumentType;
  copyLabel: 'ORIGINAL' | 'DUPLICATE' | 'TRIPLICATE';
  docNumber: string;
  issueDate: string;
  dueDate: string;
  sellerName: string;
  sellerMobile: string;
  sellerGstin: string;
  sellerPan: string;
  sellerAddress: string;
  buyerName: string;
  buyerGstin: string;
  buyerPan: string;
  buyerAddress: string;
  placeOfSupply: string;
  dispatchFrom: string;
  destination: string;
  transporterName: string;
  vehicleNumber: string;
  waybillRef: string;
  bankAccountName: string;
  bankIfsc: string;
  bankAccountNo: string;
  bankName: string;
  receivedAmount: number;
  notes: string;
  taxMode: TaxMode;
  lines: InvoiceLineItem[];
}

export interface IssuedInvoiceRecord {
  id: string;
  docType: InvoiceDocumentType;
  docNumber: string;
  issueDate: string;
  buyerName: string;
  destination: string;
  itemCount: number;
  totalQty: number;
  grandTotal: number;
  createdAt: string;
  draft: InvoiceDraft;
}

export const SELLER_PROFILE_KEY = 'talkstock-invoice-profile-v1';
export const ISSUED_DOCS_KEY = 'talkstock-issued-docs-v1';

export const DEFAULT_SELLER_PROFILE: SellerProfile = {
  sellerName: 'TalkStock Provision & Wholesale',
  sellerMobile: '',
  sellerGstin: '',
  sellerPan: '',
  sellerAddress: 'Main Bazaar Market, Ledger Godown #02',
  dispatchFrom: 'Local Warehouse',
  bankAccountName: '',
  bankIfsc: '',
  bankAccountNo: '',
  bankName: '',
};

export const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const;

export function generateDocNumber(docType: InvoiceDocumentType): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `${docType === 'INVOICE' ? 'INV' : 'EWB'}-${y}${m}${d}-${suffix}`;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDefaultDueIsoDate(days = 7): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10);
}

export function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!match) return isoDate || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function getSellerMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TS';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function loadSellerProfile(): SellerProfile {
  if (typeof window === 'undefined') return DEFAULT_SELLER_PROFILE;
  try {
    const raw = window.localStorage.getItem(SELLER_PROFILE_KEY);
    if (!raw) return DEFAULT_SELLER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<SellerProfile>;
    return {
      sellerName:
        typeof parsed.sellerName === 'string' && parsed.sellerName.trim()
          ? parsed.sellerName.slice(0, 120)
          : DEFAULT_SELLER_PROFILE.sellerName,
      sellerMobile:
        typeof parsed.sellerMobile === 'string' ? parsed.sellerMobile.slice(0, 25) : '',
      sellerGstin:
        typeof parsed.sellerGstin === 'string' ? parsed.sellerGstin.slice(0, 20) : '',
      sellerPan:
        typeof parsed.sellerPan === 'string' ? parsed.sellerPan.slice(0, 15) : '',
      sellerAddress:
        typeof parsed.sellerAddress === 'string'
          ? parsed.sellerAddress.slice(0, 240)
          : DEFAULT_SELLER_PROFILE.sellerAddress,
      dispatchFrom:
        typeof parsed.dispatchFrom === 'string'
          ? parsed.dispatchFrom.slice(0, 120)
          : DEFAULT_SELLER_PROFILE.dispatchFrom,
      bankAccountName:
        typeof parsed.bankAccountName === 'string'
          ? parsed.bankAccountName.slice(0, 120)
          : '',
      bankIfsc:
        typeof parsed.bankIfsc === 'string' ? parsed.bankIfsc.slice(0, 20) : '',
      bankAccountNo:
        typeof parsed.bankAccountNo === 'string' ? parsed.bankAccountNo.slice(0, 40) : '',
      bankName:
        typeof parsed.bankName === 'string' ? parsed.bankName.slice(0, 120) : '',
    };
  } catch {
    return DEFAULT_SELLER_PROFILE;
  }
}

export function saveSellerProfile(profile: SellerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SELLER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function loadIssuedDocs(): IssuedInvoiceRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ISSUED_DOCS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (r): r is IssuedInvoiceRecord =>
          Boolean(r) &&
          typeof r.id === 'string' &&
          typeof r.docNumber === 'string' &&
          Boolean(r.draft) &&
          Array.isArray(r.draft.lines)
      )
      .slice(0, 25);
  } catch {
    return [];
  }
}

export function saveIssuedDoc(record: IssuedInvoiceRecord): IssuedInvoiceRecord[] {
  const existing = loadIssuedDocs().filter((r) => r.docNumber !== record.docNumber);
  const next = [record, ...existing].slice(0, 25);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ISSUED_DOCS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function suggestHsnForCategory(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('grain') || lower.includes('flour')) return '1006';
  if (lower.includes('oil') || lower.includes('ghee')) return '1512';
  if (lower.includes('tea') || lower.includes('beverage')) return '0902';
  if (lower.includes('pulse') || lower.includes('dal')) return '0713';
  if (lower.includes('dairy') || lower.includes('milk')) return '0401';
  if (lower.includes('snack') || lower.includes('bakery')) return '1905';
  if (lower.includes('care') || lower.includes('soap')) return '3401';
  if (lower.includes('household') || lower.includes('detergent')) return '3402';
  if (lower.includes('spice')) return '0910';
  return '2106';
}

export function buildInitialLines(
  catalog: InvoiceCatalogItem[],
  recentDispatches: InvoiceSeedDispatch[] = []
): InvoiceLineItem[] {
  const lines: InvoiceLineItem[] = [];
  const seenIds = new Set<string>();

  for (const d of recentDispatches) {
    if (lines.length >= 4) break;
    if (!Number.isFinite(d.qty) || d.qty <= 0) continue;
    const match = catalog.find(
      (c) =>
        (d.productId && c.id === d.productId) ||
        (d.sku && c.sku && c.sku.toLowerCase() === d.sku.toLowerCase()) ||
        c.name.toLowerCase() === d.name.toLowerCase()
    );
    if (!match || seenIds.has(match.id)) continue;
    seenIds.add(match.id);
    lines.push({
      id: `line-${match.id}-${lines.length}`,
      productId: match.id,
      sku: match.sku || match.id.slice(0, 8).toUpperCase(),
      name: match.name,
      hsn: suggestHsnForCategory(match.category),
      qty: Number(d.qty.toFixed(3)),
      unit: match.unit,
      unitPrice: match.unitPrice,
      gstRate: 5,
    });
  }

  if (lines.length === 0 && catalog.length > 0) {
    for (const item of catalog.slice(0, 2)) {
      lines.push({
        id: `line-${item.id}-${lines.length}`,
        productId: item.id,
        sku: item.sku || item.id.slice(0, 8).toUpperCase(),
        name: item.name,
        hsn: suggestHsnForCategory(item.category),
        qty: Math.min(5, Math.max(1, item.availableStock || 1)),
        unit: item.unit,
        unitPrice: item.unitPrice,
        gstRate: 5,
      });
    }
  }

  return lines;
}

export function computeLineAmounts(line: InvoiceLineItem) {
  const qty = Math.max(0, Number.isFinite(line.qty) ? line.qty : 0);
  const rate = Math.max(0, Number.isFinite(line.unitPrice) ? line.unitPrice : 0);
  const gst = Math.max(0, Number.isFinite(line.gstRate) ? line.gstRate : 0);
  const taxable = Number((qty * rate).toFixed(2));
  const taxAmount = Number(((taxable * gst) / 100).toFixed(2));
  const total = Number((taxable + taxAmount).toFixed(2));
  return { taxable, taxAmount, total };
}

export function computeInvoiceTotals(lines: InvoiceLineItem[], taxMode: TaxMode) {
  let subtotal = 0;
  let totalTax = 0;
  let totalQty = 0;
  const gstRatesPresent = new Set<number>();

  for (const line of lines) {
    const { taxable, taxAmount } = computeLineAmounts(line);
    subtotal += taxable;
    totalTax += taxAmount;
    totalQty += Math.max(0, Number.isFinite(line.qty) ? line.qty : 0);
    if (taxAmount > 0 && Number.isFinite(line.gstRate)) {
      gstRatesPresent.add(line.gstRate);
    }
  }

  subtotal = Number(subtotal.toFixed(2));
  totalTax = Number(totalTax.toFixed(2));
  const cgst = taxMode === 'CGST_SGST' ? Number((totalTax / 2).toFixed(2)) : 0;
  const sgst = taxMode === 'CGST_SGST' ? Number((totalTax - cgst).toFixed(2)) : 0;
  const igst = taxMode === 'IGST' ? totalTax : 0;
  const grandTotal = Number((subtotal + totalTax).toFixed(2));
  const singleGstRate = gstRatesPresent.size === 1 ? Array.from(gstRatesPresent)[0] : null;

  return {
    subtotal,
    totalTax,
    cgst,
    sgst,
    igst,
    grandTotal,
    totalQty: Number(totalQty.toFixed(3)),
    singleGstRate,
  };
}

/**
 * Formats numbers in standard Indian grouping (`1,16,348`), showing decimals only when non-zero.
 */
export function formatIndianNumber(amount: number): string {
  const clean = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(clean - Math.round(clean)) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(clean);
}

export function formatInr(amount: number): string {
  return `₹ ${formatIndianNumber(amount)}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'SevenTy',
  'Eighty',
  'Ninety',
].map((t) => (t === 'SevenTy' ? 'Seventy' : t));

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n] || '';
  const tens = TENS[Math.floor(n / 10)] || '';
  const ones = ONES[n % 10] || '';
  return ones ? `${tens} ${ones}` : tens;
}

function belowThousandToWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/**
 * Converts an INR amount into Indian numbering system words
 * (e.g. `116348` -> `"One Lakh Sixteen Thousand Three Hundred Forty Eight Rupees"`).
 */
export function amountToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Zero Rupees';

  const whole = Math.floor(amount + 1e-6);
  const paise = Math.round((amount - whole) * 100);

  const parts: string[] = [];
  let rem = whole;

  const crore = Math.floor(rem / 10_000_000);
  rem %= 10_000_000;
  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;

  if (crore > 0) parts.push(`${belowThousandToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rem > 0) parts.push(belowThousandToWords(rem));

  const rupeeStr = `${parts.join(' ').trim() || 'Zero'} Rupees`;
  if (paise > 0) {
    return `${rupeeStr} and ${twoDigitsToWords(paise)} Paise`;
  }
  return rupeeStr;
}

/**
 * Formula-injection safe CSV cell escaping (neutralizes leading =, +, -, @, \t, \r).
 */
function safeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[\t\r ]*[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportInvoiceWaybillCsv(draft: InvoiceDraft): void {
  const totals = computeInvoiceTotals(draft.lines, draft.taxMode);
  const rows: string[] = [
    [
      'Document Type',
      'Copy',
      'Document No',
      'Invoice Date',
      'Due Date',
      'Seller',
      'Seller Mobile',
      'Seller GSTIN',
      'Seller PAN',
      'Buyer / Consignee',
      'Buyer GSTIN',
      'Buyer PAN',
      'Place of Supply',
      'Dispatch From',
      'Destination',
      'Transporter',
      'Vehicle No',
      'Waybill / LR Ref',
      'SKU',
      'Item Description',
      'HSN',
      'Quantity',
      'Unit',
      'Rate (INR)',
      'Taxable Value (INR)',
      'GST %',
      'Tax Amount (INR)',
      'Line Amount (INR)',
    ]
      .map(safeCsvCell)
      .join(','),
  ];

  for (const line of draft.lines) {
    const { taxable, taxAmount, total } = computeLineAmounts(line);
    rows.push(
      [
        draft.docType,
        draft.copyLabel,
        draft.docNumber,
        draft.issueDate,
        draft.dueDate,
        draft.sellerName,
        draft.sellerMobile,
        draft.sellerGstin,
        draft.sellerPan,
        draft.buyerName,
        draft.buyerGstin,
        draft.buyerPan,
        draft.placeOfSupply,
        draft.dispatchFrom,
        draft.destination,
        draft.transporterName,
        draft.vehicleNumber,
        draft.waybillRef,
        line.sku,
        line.name,
        line.hsn,
        line.qty,
        line.unit,
        line.unitPrice.toFixed(2),
        taxable.toFixed(2),
        line.gstRate,
        taxAmount.toFixed(2),
        total.toFixed(2),
      ]
        .map(safeCsvCell)
        .join(',')
    );
  }

  rows.push(
    [
      '',
      '',
      draft.docNumber,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'SUBTOTAL / GRAND TOTAL',
      '',
      '',
      '',
      totals.totalQty,
      '',
      '',
      totals.subtotal.toFixed(2),
      '',
      totals.totalTax.toFixed(2),
      totals.grandTotal.toFixed(2),
    ]
      .map(safeCsvCell)
      .join(',')
  );

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeDocNo = draft.docNumber.replace(/[^A-Za-z0-9_-]/g, '_');
  link.href = url;
  link.download = `${safeDocNo}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
