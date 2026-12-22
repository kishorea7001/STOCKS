'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Printer,
  Download,
  Plus,
  Trash2,
  FileText,
  Truck,
  Check,
} from 'lucide-react';
import {
  GST_RATE_OPTIONS,
  InvoiceCatalogItem,
  InvoiceDocumentType,
  InvoiceDraft,
  InvoiceLineItem,
  InvoiceSeedDispatch,
  IssuedInvoiceRecord,
  TaxMode,
  amountToIndianWords,
  buildInitialLines,
  computeInvoiceTotals,
  computeLineAmounts,
  exportInvoiceWaybillCsv,
  formatDisplayDate,
  formatIndianNumber,
  formatInr,
  generateDocNumber,
  getDefaultDueIsoDate,
  getSellerMonogram,
  getTodayIsoDate,
  loadIssuedDocs,
  loadSellerProfile,
  saveIssuedDoc,
  saveSellerProfile,
  suggestHsnForCategory,
} from '@/lib/invoice-waybill';

export interface InvoiceWaybillModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: InvoiceCatalogItem[];
  recentDispatches?: InvoiceSeedDispatch[];
  onDeductStock?: (
    lines: InvoiceLineItem[],
    docNumber: string,
    docType: InvoiceDocumentType
  ) => Promise<void> | void;
}

type ModalTab = 'compose' | 'preview' | 'history';

const COPY_LABELS: Array<InvoiceDraft['copyLabel']> = [
  'ORIGINAL',
  'DUPLICATE',
  'TRIPLICATE',
];

function buildInitialDraft(
  docType: InvoiceDocumentType,
  catalog: InvoiceCatalogItem[],
  recentDispatches: InvoiceSeedDispatch[]
): InvoiceDraft {
  const seller = loadSellerProfile();
  return {
    docType,
    copyLabel: 'ORIGINAL',
    docNumber: generateDocNumber(docType),
    issueDate: getTodayIsoDate(),
    dueDate: getDefaultDueIsoDate(7),
    sellerName: seller.sellerName,
    sellerMobile: seller.sellerMobile,
    sellerGstin: seller.sellerGstin,
    sellerPan: seller.sellerPan,
    sellerAddress: seller.sellerAddress,
    buyerName: '',
    buyerGstin: '',
    buyerPan: '',
    buyerAddress: '',
    placeOfSupply: '',
    dispatchFrom: seller.dispatchFrom,
    destination: '',
    transporterName: '',
    vehicleNumber: '',
    waybillRef: '',
    bankAccountName: seller.bankAccountName,
    bankIfsc: seller.bankIfsc,
    bankAccountNo: seller.bankAccountNo,
    bankName: seller.bankName,
    receivedAmount: 0,
    notes:
      'We declare that this invoice shows the actual price of the goods and services described and that all particulars are true and correct.',
    taxMode: 'IGST',
    lines: buildInitialLines(catalog, recentDispatches),
  };
}

/**
 * Normalizes older persisted invoice records from localStorage so newly added fields
 * always have safe defaults when reloaded from Issued History.
 */
function normalizeDraftRecord(raw: Partial<InvoiceDraft>): InvoiceDraft {
  return {
    docType: raw.docType === 'WAYBILL' ? 'WAYBILL' : 'INVOICE',
    copyLabel:
      raw.copyLabel === 'DUPLICATE' || raw.copyLabel === 'TRIPLICATE'
        ? raw.copyLabel
        : 'ORIGINAL',
    docNumber: raw.docNumber || generateDocNumber('INVOICE'),
    issueDate: raw.issueDate || getTodayIsoDate(),
    dueDate: raw.dueDate || getDefaultDueIsoDate(7),
    sellerName: raw.sellerName || '',
    sellerMobile: raw.sellerMobile || '',
    sellerGstin: raw.sellerGstin || '',
    sellerPan: raw.sellerPan || '',
    sellerAddress: raw.sellerAddress || '',
    buyerName: raw.buyerName || '',
    buyerGstin: raw.buyerGstin || '',
    buyerPan: raw.buyerPan || '',
    buyerAddress: raw.buyerAddress || '',
    placeOfSupply: raw.placeOfSupply || '',
    dispatchFrom: raw.dispatchFrom || '',
    destination: raw.destination || '',
    transporterName: raw.transporterName || '',
    vehicleNumber: raw.vehicleNumber || '',
    waybillRef: raw.waybillRef || '',
    bankAccountName: raw.bankAccountName || '',
    bankIfsc: raw.bankIfsc || '',
    bankAccountNo: raw.bankAccountNo || '',
    bankName: raw.bankName || '',
    receivedAmount: Number.isFinite(raw.receivedAmount) ? Number(raw.receivedAmount) : 0,
    notes:
      raw.notes ||
      'We declare that this invoice shows the actual price of the goods and services described and that all particulars are true and correct.',
    taxMode: raw.taxMode === 'CGST_SGST' ? 'CGST_SGST' : 'IGST',
    lines: Array.isArray(raw.lines) ? raw.lines : [],
  };
}

/**
 * Printable A4 Tax Invoice / Dispatch Waybill structured directly after the reference PDF:
 * - Top `TAX INVOICE` + boxed `[ORIGINAL]` tag
 * - Monogram badge + Seller title, address, Mobile, GSTIN, PAN Number
 * - Shaded 3-column strip (`Invoice No.`, `Invoice Date`, `Due Date`)
 * - `BILL TO` block with Buyer Name, Address, GSTIN, PAN Number, Place of Supply
 * - 6-column table (`ITEMS`, `HSN`, `QTY.`, `RATE`, `TAX` w/ stacked %, `AMOUNT`) + `SUBTOTAL` bar
 * - Bottom split: Left (`BANK DETAILS` + `TERMS AND CONDITIONS`), Right (Taxable, IGST/CGST+SGST,
 *   Total Amount, Received Amount, Total Amount in words, Signatory box + label)
 */
function PrintableDocumentSheet({ draft }: { draft: InvoiceDraft }) {
  const totals = computeInvoiceTotals(draft.lines, draft.taxMode);
  const isWaybill = draft.docType === 'WAYBILL';
  const monogram = getSellerMonogram(draft.sellerName);
  const hasTransportMeta = Boolean(
    draft.destination.trim() ||
      draft.transporterName.trim() ||
      draft.vehicleNumber.trim() ||
      draft.waybillRef.trim()
  );

  return (
    <div className="bg-[#FAF8F5] text-[#1C1917] border border-[#D8D2C8] p-5 sm:p-8 space-y-5 font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif]">
      {/* 1. Top Title Tag */}
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1C1917]">
          {isWaybill ? 'DISPATCH WAYBILL' : 'TAX INVOICE'}
        </span>
        <span className="px-1.5 py-0.5 border border-[#D8D2C8] bg-[#F3F0EA] font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
          {draft.copyLabel}
        </span>
      </div>

      {/* 2. Seller Header Block */}
      <div className="flex items-start gap-4 pb-4 border-b-2 border-[#1C1917]">
        {/* Crisp Editorial Monogram Badge */}
        <div
          aria-hidden="true"
          className="h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 border border-[#1C1917] bg-[#EFECE6] flex items-center justify-center"
        >
          <span className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl text-[#1C1917] leading-none">
            {monogram}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl sm:text-[34px] text-[#1C1917] leading-[1.06] tracking-[-0.015em]">
            {draft.sellerName || 'Seller / Consignor Name'}
          </h3>
          {draft.sellerAddress && (
            <p className="text-[11px] sm:text-xs text-[#78716C] leading-snug">
              {draft.sellerAddress}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-[#1C1917]">
            {draft.sellerMobile && (
              <span>
                <strong className="font-semibold">Mobile:</strong>{' '}
                <span className="font-mono tabular-nums">{draft.sellerMobile}</span>
              </span>
            )}
            {draft.sellerGstin && (
              <span>
                <strong className="font-semibold">GSTIN:</strong>{' '}
                <span className="font-mono tabular-nums">{draft.sellerGstin}</span>
              </span>
            )}
            {draft.sellerPan && (
              <span>
                <strong className="font-semibold">PAN Number:</strong>{' '}
                <span className="font-mono tabular-nums">{draft.sellerPan}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Shaded 3-Column Invoice Reference Strip */}
      <div className="bg-[#EFECE6] border border-[#E2DDD5] px-4 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div>
          <span className="font-semibold text-[#1C1917]">
            {isWaybill ? 'Waybill No.:' : 'Invoice No.:'}
          </span>{' '}
          <span className="font-mono tabular-nums text-[#1C1917]">{draft.docNumber}</span>
        </div>
        <div className="sm:text-center">
          <span className="font-semibold text-[#1C1917]">
            {isWaybill ? 'Dispatch Date:' : 'Invoice Date:'}
          </span>{' '}
          <span className="font-mono tabular-nums text-[#1C1917]">
            {formatDisplayDate(draft.issueDate)}
          </span>
        </div>
        <div className="sm:text-right">
          <span className="font-semibold text-[#1C1917]">Due Date:</span>{' '}
          <span className="font-mono tabular-nums text-[#1C1917]">
            {formatDisplayDate(draft.dueDate)}
          </span>
        </div>
      </div>

      {/* 4. BILL TO (+ Dispatch Details if populated) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
        <div className={hasTransportMeta ? 'sm:col-span-7 space-y-1' : 'sm:col-span-12 space-y-1'}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#78716C]">
            BILL TO
          </p>
          <p className="text-sm font-bold uppercase tracking-[0.01em] text-[#1C1917]">
            {draft.buyerName || 'Cash / Counter Buyer'}
          </p>
          {draft.buyerAddress && (
            <p className="text-[11px] text-[#78716C] leading-relaxed whitespace-pre-line max-w-md">
              {draft.buyerAddress}
            </p>
          )}
          <div className="space-y-0.5 pt-0.5 text-[11px] text-[#1C1917]">
            {draft.buyerGstin && (
              <p>
                GSTIN:{' '}
                <span className="font-mono tabular-nums">{draft.buyerGstin}</span>
              </p>
            )}
            {draft.buyerPan && (
              <p>
                PAN Number:{' '}
                <span className="font-mono tabular-nums">{draft.buyerPan}</span>
              </p>
            )}
            {(draft.placeOfSupply || draft.destination) && (
              <p>
                Place of Supply:{' '}
                <span>{draft.placeOfSupply || draft.destination}</span>
              </p>
            )}
          </div>
        </div>

        {hasTransportMeta && (
          <div className="sm:col-span-5 border border-[#E2DDD5] bg-[#F3F0EA] p-3 space-y-1 text-[11px]">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
              WAYBILL / DISPATCH
            </p>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono tabular-nums">
              <span className="text-[#78716C]">From:</span>
              <span className="text-[#1C1917] truncate">{draft.dispatchFrom || '—'}</span>
              <span className="text-[#78716C]">Destination:</span>
              <span className="text-[#1C1917] truncate">{draft.destination || '—'}</span>
              <span className="text-[#78716C]">Transporter:</span>
              <span className="text-[#1C1917] truncate">{draft.transporterName || '—'}</span>
              <span className="text-[#78716C]">Vehicle No:</span>
              <span className="text-[#1C1917] truncate">{draft.vehicleNumber || '—'}</span>
              {draft.waybillRef && (
                <>
                  <span className="text-[#78716C]">EWB / LR:</span>
                  <span className="text-[#1C1917] truncate">{draft.waybillRef}</span>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 5. 6-Column Line Items Table + SUBTOTAL Row */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-y-2 border-[#1C1917] text-[10px] font-mono font-semibold uppercase tracking-[0.08em] text-[#1C1917]">
              <th className="py-2 pr-3 font-semibold">ITEMS</th>
              <th className="py-2 pr-3 font-semibold">HSN</th>
              <th className="py-2 pr-3 font-semibold text-right">QTY.</th>
              <th className="py-2 pr-3 font-semibold text-right">RATE</th>
              <th className="py-2 pr-3 font-semibold text-right">TAX</th>
              <th className="py-2 font-semibold text-right">AMOUNT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD5] text-xs">
            {draft.lines.map((line) => {
              const { taxAmount, total } = computeLineAmounts(line);
              return (
                <tr key={line.id}>
                  <td className="py-2.5 pr-3 align-top">
                    <p className="font-medium text-[#1C1917] uppercase">{line.name}</p>
                    {line.sku && (
                      <p className="font-mono tabular-nums text-[10px] text-[#78716C]">
                        {line.sku}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-[11px] text-[#78716C] whitespace-nowrap">
                    {line.hsn || '—'}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-right whitespace-nowrap text-[#1C1917]">
                    {line.qty} {line.unit.toUpperCase()}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-right whitespace-nowrap text-[#1C1917]">
                    {formatIndianNumber(line.unitPrice)}
                  </td>
                  <td className="py-2.5 pr-3 align-top font-mono tabular-nums text-right whitespace-nowrap">
                    <span className="block text-[#1C1917]">
                      {formatIndianNumber(taxAmount)}
                    </span>
                    <span className="block text-[10px] text-[#78716C]">
                      ({line.gstRate}%)
                    </span>
                  </td>
                  <td className="py-2.5 align-top font-mono tabular-nums text-right font-medium text-[#1C1917] whitespace-nowrap">
                    {formatIndianNumber(total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-y-2 border-[#1C1917] text-xs font-mono tabular-nums font-semibold text-[#1C1917]">
              <td className="py-2 pr-3 font-sans uppercase tracking-[0.04em]">SUBTOTAL</td>
              <td className="py-2 pr-3" />
              <td className="py-2 pr-3 text-right">{totals.totalQty}</td>
              <td className="py-2 pr-3" />
              <td className="py-2 pr-3 text-right whitespace-nowrap">
                {formatInr(totals.totalTax)}
              </td>
              <td className="py-2 text-right whitespace-nowrap">
                {formatInr(totals.grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* 6. Bottom Split: Bank + Terms (Left) | Tax Summary + Words + Signatory Box (Right) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-1 text-xs">
        {/* Left: Bank Details & Terms */}
        <div className="sm:col-span-6 space-y-5">
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#1C1917]">
              BANK DETAILS
            </p>
            <div className="grid grid-cols-[100px_1fr] gap-y-1 text-[11px]">
              <span className="text-[#78716C]">Name:</span>
              <span className="font-medium text-[#1C1917] uppercase">
                {draft.bankAccountName || draft.sellerName || '—'}
              </span>
              <span className="text-[#78716C]">IFSC Code:</span>
              <span className="font-mono tabular-nums text-[#1C1917]">
                {draft.bankIfsc || '—'}
              </span>
              <span className="text-[#78716C]">Account No:</span>
              <span className="font-mono tabular-nums text-[#1C1917]">
                {draft.bankAccountNo || '—'}
              </span>
              <span className="text-[#78716C]">Bank:</span>
              <span className="text-[#1C1917]">{draft.bankName || '—'}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#1C1917]">
              TERMS AND CONDITIONS
            </p>
            <p className="text-[11px] text-[#78716C] leading-relaxed max-w-sm">
              {draft.notes ||
                'We declare that this invoice shows the actual price of the goods and services described and that all particulars are true and correct.'}
            </p>
          </div>
        </div>

        {/* Right: Tax Breakdown, Total in Words & Signature Stamp Box */}
        <div className="sm:col-span-6 space-y-4">
          <div className="space-y-1.5 font-mono tabular-nums text-xs">
            <div className="flex justify-between text-[#1C1917]">
              <span className="font-sans">Taxable Amount</span>
              <span>{formatInr(totals.subtotal)}</span>
            </div>

            {draft.taxMode === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between text-[#1C1917]">
                  <span className="font-sans">
                    CGST
                    {totals.singleGstRate !== null
                      ? ` @${totals.singleGstRate / 2}%`
                      : ''}
                  </span>
                  <span>{formatInr(totals.cgst)}</span>
                </div>
                <div className="flex justify-between text-[#1C1917]">
                  <span className="font-sans">
                    SGST
                    {totals.singleGstRate !== null
                      ? ` @${totals.singleGstRate / 2}%`
                      : ''}
                  </span>
                  <span>{formatInr(totals.sgst)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-[#1C1917]">
                <span className="font-sans">
                  IGST{totals.singleGstRate !== null ? ` @${totals.singleGstRate}%` : ''}
                </span>
                <span>{formatInr(totals.igst)}</span>
              </div>
            )}

            <div className="flex justify-between py-2 border-y border-[#1C1917] font-semibold text-sm text-[#1C1917]">
              <span className="font-sans">Total Amount</span>
              <span>{formatInr(totals.grandTotal)}</span>
            </div>

            <div className="flex justify-between text-[#78716C] pt-0.5">
              <span className="font-sans">Received Amount</span>
              <span className="text-[#1C1917]">
                {formatInr(Math.max(0, draft.receivedAmount || 0))}
              </span>
            </div>
          </div>

          <div className="text-right space-y-0.5">
            <p className="text-[11px] font-semibold text-[#1C1917]">
              Total Amount (in words)
            </p>
            <p className="text-xs text-[#1C1917] leading-snug">
              {amountToIndianWords(totals.grandTotal)}
            </p>
          </div>

          <div className="pt-1 flex flex-col items-end">
            <div className="w-full max-w-[260px] h-[72px] border border-[#1C1917] bg-[#FAF8F5]" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#1C1917] mt-1.5 text-right">
              AUTHORISED SIGNATORY FOR
            </p>
            <p className="text-[11px] text-[#78716C] text-right">
              {draft.sellerName || 'Consignor'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Tax Invoice & Export Waybill Modal following AGENTS.md ("Warm Paper & Editorial Craft").
 * Renders the reference invoice structure with Indian currency grouping, amount-in-words,
 * bank details, HSN/Qty/Rate/Tax/Amount columns, `@media print` A4 output, and safe CSV export.
 */
export function InvoiceWaybillModal({
  isOpen,
  onClose,
  catalog,
  recentDispatches = [],
  onDeductStock,
}: InvoiceWaybillModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('compose');
  const [draft, setDraft] = useState<InvoiceDraft>(() =>
    buildInitialDraft('INVOICE', catalog, recentDispatches)
  );
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [deductStockOnIssue, setDeductStockOnIssue] = useState(false);
  const [issuedDocs, setIssuedDocs] = useState<IssuedInvoiceRecord[]>([]);
  const [profileSaved, setProfileSaved] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    queueMicrotask(() => {
      setDraft(buildInitialDraft('INVOICE', catalog, recentDispatches));
      setSelectedCatalogId(catalog[0]?.id ?? '');
      setIssuedDocs(loadIssuedDocs());
      setDeductStockOnIssue(false);
      setStatusError(null);
      setProfileSaved(false);
      setActiveTab('compose');
    });
  }, [isOpen, catalog, recentDispatches]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const totals = useMemo(
    () => computeInvoiceTotals(draft.lines, draft.taxMode),
    [draft.lines, draft.taxMode]
  );

  const handleSwitchDocType = (nextType: InvoiceDocumentType) => {
    setDraft((prev) => ({
      ...prev,
      docType: nextType,
      docNumber: generateDocNumber(nextType),
    }));
  };

  const handleSaveSellerDefaults = () => {
    saveSellerProfile({
      sellerName: draft.sellerName.trim() || 'TalkStock Provision & Wholesale',
      sellerMobile: draft.sellerMobile.trim(),
      sellerGstin: draft.sellerGstin.trim(),
      sellerPan: draft.sellerPan.trim(),
      sellerAddress: draft.sellerAddress.trim(),
      dispatchFrom: draft.dispatchFrom.trim(),
      bankAccountName: draft.bankAccountName.trim(),
      bankIfsc: draft.bankIfsc.trim(),
      bankAccountNo: draft.bankAccountNo.trim(),
      bankName: draft.bankName.trim(),
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2200);
  };

  const handleAddLineFromCatalog = () => {
    const item = catalog.find((c) => c.id === selectedCatalogId) ?? catalog[0];
    if (!item) {
      setDraft((prev) => ({
        ...prev,
        lines: [
          ...prev.lines,
          {
            id: `line-custom-${Date.now()}`,
            sku: 'EXPORT-ITEM',
            name: 'Custom Export Item',
            hsn: '2106',
            qty: 1,
            unit: 'NOS',
            unitPrice: 100,
            gstRate: 18,
          },
        ],
      }));
      return;
    }

    setDraft((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: `line-${item.id}-${Date.now()}`,
          productId: item.id,
          sku: item.sku || item.id.slice(0, 8).toUpperCase(),
          name: item.name,
          hsn: suggestHsnForCategory(item.category),
          qty: 1,
          unit: item.unit,
          unitPrice: item.unitPrice,
          gstRate: 5,
        },
      ],
    }));
    setStatusError(null);
  };

  const updateLine = (lineId: string, patch: Partial<InvoiceLineItem>) => {
    setDraft((prev) => ({
      ...prev,
      lines: prev.lines.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    }));
    setStatusError(null);
  };

  const removeLine = (lineId: string) => {
    setDraft((prev) => ({
      ...prev,
      lines: prev.lines.filter((line) => line.id !== lineId),
    }));
  };

  const validateDraft = (): string | null => {
    if (!draft.sellerName.trim()) return 'Consignor / seller name is required.';
    if (draft.lines.length === 0) return 'Add at least one item to issue an invoice or waybill.';
    for (const line of draft.lines) {
      if (!line.name.trim()) return 'Every line item needs a description.';
      if (!Number.isFinite(line.qty) || line.qty <= 0) {
        return `Quantity for "${line.name}" must be greater than 0.`;
      }
      if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
        return `Rate for "${line.name}" must be 0 or greater.`;
      }
    }
    return null;
  };

  const persistCurrentRecord = (): IssuedInvoiceRecord => {
    const record: IssuedInvoiceRecord = {
      id: `doc-${Date.now()}`,
      docType: draft.docType,
      docNumber: draft.docNumber,
      issueDate: draft.issueDate,
      buyerName: draft.buyerName.trim() || 'Cash / Counter Buyer',
      destination:
        draft.placeOfSupply.trim() ||
        draft.destination.trim() ||
        draft.dispatchFrom.trim() ||
        'Local',
      itemCount: draft.lines.length,
      totalQty: totals.totalQty,
      grandTotal: totals.grandTotal,
      createdAt: new Date().toISOString(),
      draft: {
        ...draft,
        lines: draft.lines.map((l) => ({ ...l })),
      },
    };
    const nextHistory = saveIssuedDoc(record);
    setIssuedDocs(nextHistory);
    return record;
  };

  const handleIssueAndPrint = async () => {
    const validationError = validateDraft();
    if (validationError) {
      setStatusError(validationError);
      return;
    }

    setStatusError(null);
    setIssuing(true);
    try {
      if (deductStockOnIssue && onDeductStock) {
        await onDeductStock(draft.lines, draft.docNumber, draft.docType);
        setDeductStockOnIssue(false);
      }
      persistCurrentRecord();
      window.setTimeout(() => {
        window.print();
      }, 60);
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : 'Unable to process dispatch.');
    } finally {
      setIssuing(false);
    }
  };

  const handleDownloadCsv = () => {
    const validationError = validateDraft();
    if (validationError) {
      setStatusError(validationError);
      return;
    }
    setStatusError(null);
    persistCurrentRecord();
    exportInvoiceWaybillCsv(draft);
  };

  const handleLoadRecord = (record: IssuedInvoiceRecord) => {
    setDraft(normalizeDraftRecord(record.draft));
    setActiveTab('preview');
    setStatusError(null);
  };

  const printPortal =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="invoice-print-sheet">
            <PrintableDocumentSheet draft={draft} />
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {printPortal}

      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-modal-title"
          >
            {/* Flat matte dimmed backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              style={{ backgroundColor: 'rgba(28, 25, 23, 0.28)' }}
              className="fixed inset-0"
            />

            {/* Matte Alabaster Modal Sheet */}
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              style={{ boxShadow: '8px 8px 0px #DFD9CE' }}
              className="tactile-scope relative z-10 w-full max-w-4xl max-h-[90dvh] flex flex-col bg-[#FAF8F5] border border-[#1C1917] text-[#1C1917] overflow-hidden"
            >
              {/* Modal Header */}
              <header className="p-4 sm:p-6 pb-4 border-b border-[#E2DDD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div>
                  <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.12em] text-[#78716C]">
                    Dispatch &amp; Billing · {draft.docNumber}
                  </p>
                  <h2
                    id="invoice-modal-title"
                    className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl sm:text-3xl text-[#1C1917] leading-tight mt-0.5"
                  >
                    Tax Invoice &amp; Waybill
                  </h2>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                  {/* Copy Label */}
                  <select
                    aria-label="Invoice copy label"
                    value={draft.copyLabel}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        copyLabel: e.target.value as InvoiceDraft['copyLabel'],
                      }))
                    }
                    className="px-2 py-1 text-[10px] font-mono uppercase bg-[#F3F0EA] border border-[#D8D2C8] text-[#1C1917]"
                  >
                    {COPY_LABELS.map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>

                  {/* Document Type Switch */}
                  <div className="inline-flex border border-[#D8D2C8] bg-[#F3F0EA] p-0.5">
                    <button
                      type="button"
                      onClick={() => handleSwitchDocType('INVOICE')}
                      className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.06em] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        draft.docType === 'INVOICE'
                          ? 'bg-[#1C1917] text-[#FAF8F5]'
                          : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      <FileText className="h-3 w-3" />
                      <span>Invoice</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchDocType('WAYBILL')}
                      className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.06em] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        draft.docType === 'WAYBILL'
                          ? 'bg-[#1C1917] text-[#FAF8F5]'
                          : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      <Truck className="h-3 w-3" />
                      <span>Waybill</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close invoice generator"
                    className="h-8 w-8 rounded-full border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </header>

              {/* Sub-navigation Tabs */}
              <div className="px-4 sm:px-6 py-2.5 border-b border-[#E2DDD5] bg-[#F3F0EA] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ['compose', '1. Compose'],
                      ['preview', '2. Preview Invoice'],
                      ['history', `3. Issued (${issuedDocs.length})`],
                    ] as Array<[ModalTab, string]>
                  ).map(([tabKey, label]) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setActiveTab(tabKey)}
                      className={`px-3 py-1 text-[11px] font-mono uppercase tracking-[0.05em] border cursor-pointer transition-colors ${
                        activeTab === tabKey
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                          : 'border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <span className="hidden sm:inline font-mono tabular-nums text-xs font-medium text-[#1C1917]">
                  Total: {formatInr(totals.grandTotal)}
                </span>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
                {statusError && (
                  <p
                    role="alert"
                    className="font-mono text-xs text-[#C84B31] border border-[#C84B31] bg-[#FAF8F5] px-3 py-2"
                  >
                    {statusError}
                  </p>
                )}

                {activeTab === 'compose' && (
                  <div className="space-y-5">
                    {/* Seller & Bank Details vs Buyer & Dates */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Seller & Bank Card */}
                      <section className="p-4 bg-[#EFECE6] border border-[#D8D2C8] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                            Seller &amp; Bank Details
                          </span>
                          <button
                            type="button"
                            onClick={handleSaveSellerDefaults}
                            className="px-2 py-0.5 border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] text-[10px] font-mono uppercase tracking-[0.05em] cursor-pointer inline-flex items-center gap-1"
                          >
                            {profileSaved && <Check className="h-2.5 w-2.5" />}
                            <span>{profileSaved ? 'Saved' : 'Save Default'}</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.sellerName}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, sellerName: e.target.value }))
                              }
                              placeholder="Business / Shop Name"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.sellerMobile}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, sellerMobile: e.target.value }))
                              }
                              placeholder="Mobile No."
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.sellerGstin}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  sellerGstin: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="Seller GSTIN"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.sellerPan}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  sellerPan: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="Seller PAN Number"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>

                          <input
                            type="text"
                            value={draft.sellerAddress}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, sellerAddress: e.target.value }))
                            }
                            placeholder="Seller Address (Street, City, State, PIN)"
                            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                          />

                          <div className="pt-2 border-t border-[#D8D2C8] grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.bankAccountName}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, bankAccountName: e.target.value }))
                              }
                              placeholder="Bank A/c Name"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.bankIfsc}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  bankIfsc: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="IFSC Code"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.bankAccountNo}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, bankAccountNo: e.target.value }))
                              }
                              placeholder="Account No."
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.bankName}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, bankName: e.target.value }))
                              }
                              placeholder="Bank & Branch"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>
                        </div>
                      </section>

                      {/* Bill To & Dates & Waybill */}
                      <section className="p-4 bg-[#F3F0EA] border border-[#E2DDD5] space-y-3">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                          Bill To, Dates &amp; Logistics
                        </span>
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <label className="block">
                              <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                {draft.docType === 'WAYBILL' ? 'Waybill No.' : 'Invoice No.'}
                              </span>
                              <input
                                type="text"
                                value={draft.docNumber}
                                onChange={(e) =>
                                  setDraft((p) => ({ ...p, docNumber: e.target.value }))
                                }
                                className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                Invoice Date
                              </span>
                              <input
                                type="date"
                                value={draft.issueDate}
                                onChange={(e) =>
                                  setDraft((p) => ({ ...p, issueDate: e.target.value }))
                                }
                                className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                Due Date
                              </span>
                              <input
                                type="date"
                                value={draft.dueDate}
                                onChange={(e) =>
                                  setDraft((p) => ({ ...p, dueDate: e.target.value }))
                                }
                                className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.buyerName}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, buyerName: e.target.value }))
                              }
                              placeholder="Buyer / Consignee Name"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.placeOfSupply}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, placeOfSupply: e.target.value }))
                              }
                              placeholder="Place of Supply (State)"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.buyerGstin}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  buyerGstin: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="Buyer GSTIN"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.buyerPan}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  buyerPan: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="Buyer PAN Number"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>

                          <input
                            type="text"
                            value={draft.buyerAddress}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, buyerAddress: e.target.value }))
                            }
                            placeholder="Buyer Address (Plot, Street, City, State, PIN)"
                            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                          />

                          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#E2DDD5]">
                            <input
                              type="text"
                              value={draft.destination}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, destination: e.target.value }))
                              }
                              placeholder="Destination (opt)"
                              className="w-full px-2 py-1 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.vehicleNumber}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  vehicleNumber: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="Vehicle No. (opt)"
                              className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.waybillRef}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, waybillRef: e.target.value }))
                              }
                              placeholder="EWB / LR No. (opt)"
                              className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                            />
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Line Items Builder */}
                    <section className="border border-[#E2DDD5] bg-[#FAF8F5] p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#E2DDD5]">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                            Items ({draft.lines.length})
                          </span>
                          <select
                            aria-label="Tax mode"
                            value={draft.taxMode}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, taxMode: e.target.value as TaxMode }))
                            }
                            className="px-2 py-1 text-[11px] font-mono bg-[#F3F0EA] border border-[#D8D2C8] text-[#1C1917]"
                          >
                            <option value="IGST">IGST</option>
                            <option value="CGST_SGST">CGST + SGST</option>
                          </select>

                          <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#78716C]">
                            <span>Received ₹</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={draft.receivedAmount}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  receivedAmount: Number(e.target.value) || 0,
                                }))
                              }
                              className="w-24 px-2 py-0.5 text-xs font-mono tabular-nums bg-[#F3F0EA] border border-[#D8D2C8] text-[#1C1917]"
                            />
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label="Choose inventory item"
                            value={selectedCatalogId}
                            onChange={(e) => setSelectedCatalogId(e.target.value)}
                            className="flex-1 sm:w-52 px-2.5 py-1.5 text-xs bg-[#F3F0EA] border border-[#D8D2C8] text-[#1C1917]"
                          >
                            {catalog.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} ({c.availableStock} {c.unit})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={handleAddLineFromCatalog}
                            className="px-3 py-1.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Line</span>
                          </button>
                        </div>
                      </div>

                      {draft.lines.length === 0 ? (
                        <p className="text-xs text-[#78716C] py-6 text-center bg-[#F3F0EA] border border-[#E2DDD5]">
                          No items added yet. Pick a catalog product above to add a line item.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {draft.lines.map((line) => {
                            const { taxAmount, total } = computeLineAmounts(line);
                            return (
                              <div
                                key={line.id}
                                className="p-3 bg-[#F3F0EA] border border-[#E2DDD5] grid grid-cols-2 sm:grid-cols-12 gap-2 items-end"
                              >
                                <label className="col-span-2 sm:col-span-4 block">
                                  <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                    Item ({line.sku})
                                  </span>
                                  <input
                                    type="text"
                                    value={line.name}
                                    onChange={(e) => updateLine(line.id, { name: e.target.value })}
                                    className="w-full px-2 py-1 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                                  />
                                </label>

                                <label className="col-span-1 sm:col-span-2 block">
                                  <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                    HSN
                                  </span>
                                  <input
                                    type="text"
                                    value={line.hsn}
                                    onChange={(e) => updateLine(line.id, { hsn: e.target.value })}
                                    className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                                  />
                                </label>

                                <label className="col-span-1 sm:col-span-2 block">
                                  <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                    Qty ({line.unit})
                                  </span>
                                  <input
                                    type="number"
                                    min="0.001"
                                    step="any"
                                    value={line.qty}
                                    onChange={(e) =>
                                      updateLine(line.id, { qty: Number(e.target.value) })
                                    }
                                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                                  />
                                </label>

                                <label className="col-span-1 sm:col-span-2 block">
                                  <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                    Rate (₹)
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={line.unitPrice}
                                    onChange={(e) =>
                                      updateLine(line.id, { unitPrice: Number(e.target.value) })
                                    }
                                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                                  />
                                </label>

                                <div className="col-span-1 sm:col-span-2 flex items-end justify-between gap-1.5">
                                  <label className="flex-1 block">
                                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                                      GST %
                                    </span>
                                    <select
                                      value={line.gstRate}
                                      onChange={(e) =>
                                        updateLine(line.id, { gstRate: Number(e.target.value) })
                                      }
                                      className="w-full px-1.5 py-1 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917]"
                                    >
                                      {GST_RATE_OPTIONS.map((rate) => (
                                        <option key={rate} value={rate}>
                                          {rate}%
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() => removeLine(line.id)}
                                    aria-label={`Remove ${line.name}`}
                                    className="h-7 w-7 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>

                                <div className="col-span-2 sm:col-span-12 flex justify-between font-mono tabular-nums text-[11px] text-[#78716C]">
                                  <span>
                                    Tax ({line.gstRate}%): {formatInr(taxAmount)}
                                  </span>
                                  <span>
                                    Amount:{' '}
                                    <strong className="text-[#1C1917]">
                                      {formatInr(total)}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                          Terms and Conditions
                        </span>
                        <input
                          type="text"
                          value={draft.notes}
                          onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                          className="w-full px-3 py-2 text-xs bg-[#F3F0EA] border border-[#E2DDD5] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                        />
                      </label>

                      {onDeductStock && (
                        <label className="flex items-center gap-2.5 p-3 bg-[#EFECE6] border border-[#D8D2C8] cursor-pointer select-none self-end">
                          <input
                            type="checkbox"
                            checked={deductStockOnIssue}
                            onChange={(e) => setDeductStockOnIssue(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#1C1917] cursor-pointer"
                          />
                          <span className="text-xs text-[#1C1917]">
                            Also deduct exported quantities from inventory when printing
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'preview' && <PrintableDocumentSheet draft={draft} />}

                {activeTab === 'history' && (
                  <div className="space-y-3">
                    {issuedDocs.length === 0 ? (
                      <div className="py-12 border border-[#E2DDD5] bg-[#F3F0EA] text-center text-xs text-[#78716C]">
                        No invoices or waybills issued in this browser yet. Generate one from
                        Compose and click Print / Save PDF or Download CSV.
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E2DDD5] border border-[#E2DDD5] bg-[#FAF8F5]">
                        {issuedDocs.map((rec) => (
                          <li
                            key={rec.id}
                            className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-1.5 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] font-mono text-[10px] uppercase">
                                  {rec.docType}
                                </span>
                                <span className="font-mono tabular-nums font-medium text-[#1C1917]">
                                  {rec.docNumber}
                                </span>
                                <span className="font-mono tabular-nums text-[10px] text-[#78716C]">
                                  {rec.issueDate}
                                </span>
                              </div>
                              <p className="text-[#78716C] mt-1">
                                {rec.buyerName} → {rec.destination} · {rec.itemCount} line(s)
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono tabular-nums font-medium text-[#1C1917]">
                                {formatInr(rec.grandTotal)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleLoadRecord(rec)}
                                className="px-3 py-1 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] text-[11px] font-medium cursor-pointer"
                              >
                                Load Preview
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer Actions */}
              <footer className="px-4 sm:px-6 py-3.5 border-t border-[#E2DDD5] bg-[#F3F0EA] flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="font-mono tabular-nums text-xs text-[#78716C]">
                  {draft.lines.length} item(s) · Total Amount{' '}
                  <strong className="text-[#1C1917]">{formatInr(totals.grandTotal)}</strong>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="px-3.5 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download CSV</span>
                  </button>

                  <button
                    type="button"
                    disabled={issuing}
                    onClick={handleIssueAndPrint}
                    className="px-4 py-2 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] disabled:opacity-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>
                      {issuing
                        ? 'Processing…'
                        : `Print / Save ${draft.docType === 'WAYBILL' ? 'Waybill' : 'Invoice'}`}
                    </span>
                  </button>
                </div>
              </footer>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default InvoiceWaybillModal;
