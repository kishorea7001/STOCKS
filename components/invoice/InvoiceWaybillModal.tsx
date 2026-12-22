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
  buildInitialLines,
  computeInvoiceTotals,
  computeLineAmounts,
  exportInvoiceWaybillCsv,
  generateDocNumber,
  getTodayIsoDate,
  loadIssuedDocs,
  loadSellerProfile,
  saveIssuedDoc,
  saveSellerProfile,
  suggestHsnForCategory,
  formatInr,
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

function buildInitialDraft(
  docType: InvoiceDocumentType,
  catalog: InvoiceCatalogItem[],
  recentDispatches: InvoiceSeedDispatch[]
): InvoiceDraft {
  const seller = loadSellerProfile();
  return {
    docType,
    docNumber: generateDocNumber(docType),
    issueDate: getTodayIsoDate(),
    sellerName: seller.sellerName,
    sellerGstin: seller.sellerGstin,
    sellerAddress: seller.sellerAddress,
    buyerName: '',
    buyerGstin: '',
    buyerAddress: '',
    dispatchFrom: seller.dispatchFrom,
    destination: '',
    transporterName: '',
    vehicleNumber: '',
    waybillRef: '',
    notes: 'Goods checked and dispatched in sound condition.',
    taxMode: 'CGST_SGST',
    lines: buildInitialLines(catalog, recentDispatches),
  };
}

/**
 * Pure printable A4 editorial Tax Invoice / Transport Waybill document.
 * Rendered via React JSX (no raw HTML concatenation) and targeted by `@media print`.
 */
function PrintableDocumentSheet({ draft }: { draft: InvoiceDraft }) {
  const totals = computeInvoiceTotals(draft.lines, draft.taxMode);
  const isWaybill = draft.docType === 'WAYBILL';

  return (
    <div className="bg-[#FAF8F5] text-[#1C1917] border border-[#D8D2C8] p-6 sm:p-8 space-y-6 font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif]">
      {/* Document Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#1C1917]">
        <div>
          <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
            {isWaybill ? 'Export / Dispatch Challan & Waybill' : 'Export / Commercial Tax Invoice'}
          </p>
          <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl sm:text-4xl text-[#1C1917] leading-tight mt-1">
            {draft.sellerName || 'Consignor'}
          </h3>
          {draft.sellerAddress && (
            <p className="text-xs text-[#78716C] mt-1 max-w-md">{draft.sellerAddress}</p>
          )}
          {draft.sellerGstin && (
            <p className="font-mono tabular-nums text-[11px] text-[#1C1917] mt-1">
              GSTIN: {draft.sellerGstin}
            </p>
          )}
        </div>

        <div className="sm:text-right space-y-1 shrink-0 border border-[#E2DDD5] bg-[#F3F0EA] px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
            {isWaybill ? 'Waybill No.' : 'Invoice No.'}
          </p>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#1C1917]">
            {draft.docNumber}
          </p>
          <p className="font-mono tabular-nums text-[11px] text-[#78716C]">
            Date: <span className="text-[#1C1917]">{draft.issueDate}</span>
          </p>
        </div>
      </div>

      {/* Consignee & Transport Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border border-[#E2DDD5] bg-[#F3F0EA] p-4 space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
            {isWaybill ? 'Consignee / Ship To' : 'Billed & Shipped To'}
          </p>
          <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl text-[#1C1917]">
            {draft.buyerName || 'Cash / Counter Buyer'}
          </p>
          <p className="text-xs text-[#78716C]">
            {draft.buyerAddress || draft.destination || 'Local delivery / pickup'}
          </p>
          {draft.buyerGstin && (
            <p className="font-mono tabular-nums text-[11px] text-[#1C1917]">
              GSTIN: {draft.buyerGstin}
            </p>
          )}
        </div>

        <div className="border border-[#E2DDD5] bg-[#F3F0EA] p-4 space-y-1.5 text-xs">
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
            Logistics &amp; Dispatch
          </p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono tabular-nums text-[11px]">
            <span className="text-[#78716C]">From:</span>
            <span className="text-[#1C1917] truncate">{draft.dispatchFrom || '—'}</span>
            <span className="text-[#78716C]">To:</span>
            <span className="text-[#1C1917] truncate">{draft.destination || '—'}</span>
            <span className="text-[#78716C]">Transporter:</span>
            <span className="text-[#1C1917] truncate">{draft.transporterName || 'Self / Local'}</span>
            <span className="text-[#78716C]">Vehicle No:</span>
            <span className="text-[#1C1917] truncate">{draft.vehicleNumber || '—'}</span>
            <span className="text-[#78716C]">LR / EWB Ref:</span>
            <span className="text-[#1C1917] truncate">{draft.waybillRef || '—'}</span>
          </div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-y border-[#1C1917] text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C]">
              <th className="py-2 pr-2 font-normal">#</th>
              <th className="py-2 pr-3 font-normal">Description / SKU</th>
              <th className="py-2 pr-3 font-normal">HSN</th>
              <th className="py-2 pr-3 font-normal text-right">Qty</th>
              <th className="py-2 pr-3 font-normal text-right">Rate</th>
              <th className="py-2 pr-3 font-normal text-right">GST</th>
              <th className="py-2 font-normal text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD5] text-xs">
            {draft.lines.map((line, index) => {
              const { total } = computeLineAmounts(line);
              return (
                <tr key={line.id}>
                  <td className="py-2.5 pr-2 font-mono tabular-nums text-[11px] text-[#78716C]">
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-medium text-[#1C1917]">{line.name}</p>
                    <p className="font-mono tabular-nums text-[10px] text-[#78716C]">
                      {line.sku}
                    </p>
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[11px] text-[#78716C]">
                    {line.hsn || '—'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-right whitespace-nowrap">
                    {line.qty} {line.unit}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-right whitespace-nowrap">
                    {formatInr(line.unitPrice)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-right whitespace-nowrap text-[#78716C]">
                    {line.gstRate}%
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-right font-medium text-[#1C1917] whitespace-nowrap">
                    {formatInr(total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totals & Signatures Footer */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-4 border-t border-[#E2DDD5]">
        <div className="space-y-2 max-w-sm">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
            Declaration &amp; Notes
          </p>
          <p className="text-[11px] text-[#78716C] leading-relaxed">
            {draft.notes || 'Certified true and correct dispatch particulars.'}
          </p>
          <div className="pt-4">
            <div className="w-44 border-b border-[#1C1917]" />
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C] mt-1">
              Authorized Signatory
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64 border border-[#D8D2C8] bg-[#F3F0EA] p-4 space-y-1.5 font-mono tabular-nums text-xs">
          <div className="flex justify-between text-[#78716C]">
            <span>Total Units</span>
            <span className="text-[#1C1917]">{totals.totalQty}</span>
          </div>
          <div className="flex justify-between text-[#78716C]">
            <span>Taxable Value</span>
            <span className="text-[#1C1917]">{formatInr(totals.subtotal)}</span>
          </div>
          {draft.taxMode === 'CGST_SGST' ? (
            <>
              <div className="flex justify-between text-[#78716C]">
                <span>CGST</span>
                <span className="text-[#1C1917]">{formatInr(totals.cgst)}</span>
              </div>
              <div className="flex justify-between text-[#78716C]">
                <span>SGST</span>
                <span className="text-[#1C1917]">{formatInr(totals.sgst)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-[#78716C]">
              <span>IGST</span>
              <span className="text-[#1C1917]">{formatInr(totals.igst)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#1C1917] text-sm font-semibold text-[#1C1917]">
            <span>Grand Total</span>
            <span>{formatInr(totals.grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Tax Invoice & Export Waybill Modal following AGENTS.md ("Warm Paper & Editorial Craft").
 * Supports printing/saving A4 PDF via native `@media print`, formula-safe CSV export,
 * saved seller profile defaults, issued document history, and optional stock deduction.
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

  // Re-initialize fresh draft when opened so catalog rates & recent dispatches stay current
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
      sellerName: draft.sellerName.trim() || 'TalkStock Provision',
      sellerGstin: draft.sellerGstin.trim(),
      sellerAddress: draft.sellerAddress.trim(),
      dispatchFrom: draft.dispatchFrom.trim(),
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
            unit: 'units',
            unitPrice: 100,
            gstRate: 5,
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
        return `Unit rate for "${line.name}" must be 0 or greater.`;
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
      buyerName: draft.buyerName.trim() || 'Counter / Cash Buyer',
      destination: draft.destination.trim() || draft.dispatchFrom.trim() || 'Local',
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
    setDraft(record.draft);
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
                    Export Invoice &amp; Waybill
                  </h2>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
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
                      ['preview', '2. Preview Sheet'],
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
                    {/* Party & Transport Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Seller / Consignor */}
                      <section className="p-4 bg-[#EFECE6] border border-[#D8D2C8] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                            Consignor (Seller)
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
                          <input
                            type="text"
                            value={draft.sellerName}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, sellerName: e.target.value }))
                            }
                            placeholder="Shop / Business Name"
                            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.sellerGstin}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, sellerGstin: e.target.value.toUpperCase() }))
                              }
                              placeholder="Seller GSTIN (opt)"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="date"
                              value={draft.issueDate}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, issueDate: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>
                          <input
                            type="text"
                            value={draft.sellerAddress}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, sellerAddress: e.target.value }))
                            }
                            placeholder="Seller Address"
                            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                          />
                        </div>
                      </section>

                      {/* Buyer & Transport Waybill Metadata */}
                      <section className="p-4 bg-[#F3F0EA] border border-[#E2DDD5] space-y-3">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                          Consignee &amp; Transport Waybill
                        </span>
                        <div className="space-y-2">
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
                              value={draft.buyerGstin}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, buyerGstin: e.target.value.toUpperCase() }))
                              }
                              placeholder="Buyer GSTIN (opt)"
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={draft.dispatchFrom}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, dispatchFrom: e.target.value }))
                              }
                              placeholder="Dispatch From"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.destination}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, destination: e.target.value }))
                              }
                              placeholder="Destination / Port / City"
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={draft.transporterName}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, transporterName: e.target.value }))
                              }
                              placeholder="Transporter"
                              className="w-full px-2 py-1.5 text-xs bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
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
                              placeholder="Vehicle No."
                              className="w-full px-2 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                            <input
                              type="text"
                              value={draft.waybillRef}
                              onChange={(e) =>
                                setDraft((p) => ({ ...p, waybillRef: e.target.value }))
                              }
                              placeholder="EWB / LR No."
                              className="w-full px-2 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#D8D2C8] text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                            />
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Line Items Builder */}
                    <section className="border border-[#E2DDD5] bg-[#FAF8F5] p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#E2DDD5]">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                            Export Line Items ({draft.lines.length})
                          </span>
                          <select
                            aria-label="Tax mode"
                            value={draft.taxMode}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, taxMode: e.target.value as TaxMode }))
                            }
                            className="px-2 py-1 text-[11px] font-mono bg-[#F3F0EA] border border-[#D8D2C8] text-[#1C1917]"
                          >
                            <option value="CGST_SGST">Intra-state (CGST + SGST)</option>
                            <option value="IGST">Inter-state / Export (IGST)</option>
                          </select>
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
                          No items added yet. Pick a catalog product above to add a dispatch line.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {draft.lines.map((line) => {
                            const { total } = computeLineAmounts(line);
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

                                <div className="col-span-2 sm:col-span-12 flex justify-end font-mono tabular-nums text-[11px] text-[#78716C]">
                                  Line Total:{' '}
                                  <strong className="ml-1.5 text-[#1C1917]">
                                    {formatInr(total)}
                                  </strong>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {onDeductStock && (
                      <label className="flex items-center gap-2.5 p-3 bg-[#EFECE6] border border-[#D8D2C8] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={deductStockOnIssue}
                          onChange={(e) => setDeductStockOnIssue(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#1C1917] cursor-pointer"
                        />
                        <span className="text-xs text-[#1C1917]">
                          Also deduct exported quantities from active inventory ledger when printing
                        </span>
                      </label>
                    )}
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
                  {draft.lines.length} item(s) · Grand Total{' '}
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
