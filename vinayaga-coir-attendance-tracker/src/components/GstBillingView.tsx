import { FormEvent, useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { GstInvoice, GstInvoiceItem } from '../types';

interface GstBillingViewProps {
  today: string;
  invoices: GstInvoice[];
  onAdd: (payload: Partial<GstInvoice>) => Promise<GstInvoice>;
  onDelete: (id: string) => Promise<void>;
}

const COMPANY_PROFILE_KEY = 'vcp_company_gst_profile_v1';

function loadCompanyProfile() {
  try {
    const raw = localStorage.getItem(COMPANY_PROFILE_KEY);
    if (raw) return JSON.parse(raw) as { gstin: string; address: string };
  } catch {
    // ignore
  }
  return { gstin: '', address: 'Tamil Nadu, India' };
}

function saveCompanyProfile(profile: { gstin: string; address: string }) {
  try {
    localStorage.setItem(COMPANY_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

const EMPTY_ITEM: GstInvoiceItem = {
  description: 'Coir Peat Block',
  hsn: '5305',
  quantity: 1,
  unit: 'Tons',
  rate: 0,
  amount: 0,
};

export function GstBillingView({
  today,
  invoices,
  onAdd,
  onDelete,
}: GstBillingViewProps) {
  const savedProfile = useMemo(() => loadCompanyProfile(), []);
  const [companyGstin, setCompanyGstin] = useState(savedProfile.gstin);
  const [companyAddress, setCompanyAddress] = useState(savedProfile.address);

  const [invoiceNo, setInvoiceNo] = useState('');
  const [date, setDate] = useState(today);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerGstin, setBuyerGstin] = useState('');
  const [taxMode, setTaxMode] = useState<'cgst_sgst' | 'igst'>('cgst_sgst');
  const [gstRate, setGstRate] = useState(5);
  const [notes, setNotes] = useState('Thank you for your business with Vinayaga Coir Products.');
  const [items, setItems] = useState<GstInvoiceItem[]>([{ ...EMPTY_ITEM }]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [previewInvoice, setPreviewInvoice] = useState<GstInvoice | null>(null);

  const subtotal = useMemo(
    () =>
      Math.round(
        items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.rate) || 0), 0) *
          100
      ) / 100,
    [items]
  );
  const taxAmount = Math.round(subtotal * (gstRate / 100) * 100) / 100;
  const grandTotal = Math.round((subtotal + taxAmount) * 100) / 100;

  const updateItem = (idx: number, patch: Partial<GstInvoiceItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, ...patch };
        next.amount =
          Math.round((Number(next.quantity) || 0) * (Number(next.rate) || 0) * 100) / 100;
        return next;
      })
    );
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, { ...EMPTY_ITEM, description: '' }]);
  };

  const removeItemRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!buyerName.trim()) {
      setError('Buyer / Party name is required.');
      return;
    }
    const cleanItems = items
      .filter((it) => it.description.trim() && (Number(it.quantity) || 0) > 0)
      .map((it) => ({
        ...it,
        description: it.description.trim(),
        amount:
          Math.round((Number(it.quantity) || 0) * (Number(it.rate) || 0) * 100) / 100,
      }));
    if (cleanItems.length === 0) {
      setError('Add at least one valid line item with description and quantity.');
      return;
    }

    saveCompanyProfile({ gstin: companyGstin.trim(), address: companyAddress.trim() });
    setSubmitting(true);
    try {
      const created = await onAdd({
        invoiceNo: invoiceNo.trim() || undefined,
        date,
        companyGstin: companyGstin.trim(),
        companyAddress: companyAddress.trim(),
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        buyerAddress: buyerAddress.trim(),
        buyerGstin: buyerGstin.trim(),
        taxMode,
        gstRate,
        items: cleanItems,
        subtotal,
        taxAmount,
        grandTotal,
        notes: notes.trim(),
      });
      setPreviewInvoice(created);
      setInvoiceNo('');
      setBuyerName('');
      setBuyerPhone('');
      setBuyerAddress('');
      setBuyerGstin('');
      setItems([{ ...EMPTY_ITEM }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-coir-950">
          GST Billing &amp; Tax Invoices
        </h1>
        <p className="mt-1 text-sm text-coir-600">
          Create, save, and print / export PDF GST invoices for Vinayaga Coir Products
        </p>
      </div>

      {/* Create Invoice Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-coir-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-coir-950">
          <FileText className="h-4 w-4 text-palm-700" />
          New GST Tax Invoice
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Company & Invoice Meta */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Your GSTIN (saved)
            </label>
            <input
              type="text"
              value={companyGstin}
              onChange={(e) => setCompanyGstin(e.target.value)}
              placeholder="33XXXXX0000X1Z5"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm uppercase focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Your Factory Address
            </label>
            <input
              type="text"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
              placeholder="Factory address"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Invoice # (optional)
            </label>
            <input
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              placeholder="Auto (e.g. VCP-2026-001)"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Invoice Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Buyer Details */}
        <div className="grid grid-cols-1 gap-3 border-t border-coir-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Buyer / Party Name *
            </label>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Customer / Company"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Buyer Phone
            </label>
            <input
              type="text"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Buyer GSTIN (optional)
            </label>
            <input
              type="text"
              value={buyerGstin}
              onChange={(e) => setBuyerGstin(e.target.value)}
              placeholder="33XXXXX0000X1Z5"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm uppercase focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Buyer Address
            </label>
            <input
              type="text"
              value={buyerAddress}
              onChange={(e) => setBuyerAddress(e.target.value)}
              placeholder="City, State"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="space-y-2.5 border-t border-coir-100 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-coir-700">
              Items
            </span>
            <button
              type="button"
              onClick={addItemRow}
              className="inline-flex items-center gap-1 rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-bold text-palm-800 hover:bg-palm-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </button>
          </div>

          {items.map((it, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-end gap-2 rounded-xl bg-cream-50 p-3"
            >
              <div className="col-span-12 sm:col-span-4">
                <label className="mb-1 block text-[11px] font-semibold text-coir-700">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={it.description}
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                  placeholder="Coir Peat Block / Fiber / Rope"
                  className="w-full rounded-lg border border-coir-200 bg-white px-2.5 py-1.5 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-coir-700">
                  HSN
                </label>
                <input
                  type="text"
                  value={it.hsn}
                  onChange={(e) => updateItem(idx, { hsn: e.target.value })}
                  className="w-full rounded-lg border border-coir-200 bg-white px-2.5 py-1.5 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-coir-700">
                  Qty
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={it.quantity}
                  onChange={(e) =>
                    updateItem(idx, { quantity: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-coir-200 bg-white px-2.5 py-1.5 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>
              <div className="col-span-4 sm:col-span-1">
                <label className="mb-1 block text-[11px] font-semibold text-coir-700">
                  Unit
                </label>
                <input
                  type="text"
                  value={it.unit}
                  onChange={(e) => updateItem(idx, { unit: e.target.value })}
                  className="w-full rounded-lg border border-coir-200 bg-white px-2 py-1.5 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>
              <div className="col-span-6 sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-coir-700">
                  Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={it.rate}
                  onChange={(e) =>
                    updateItem(idx, { rate: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-coir-200 bg-white px-2.5 py-1.5 text-sm focus:border-palm-600 focus:outline-none"
                />
              </div>
              <div className="col-span-6 flex items-center justify-between gap-1 sm:col-span-1 sm:justify-end">
                <span className="text-xs font-bold text-coir-900 sm:hidden">
                  ₹{((Number(it.quantity) || 0) * (Number(it.rate) || 0)).toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() => removeItemRow(idx)}
                  className="rounded-lg p-1.5 text-coir-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  aria-label="Remove row"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Tax Settings & Summary */}
        <div className="flex flex-col gap-4 border-t border-coir-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Tax Type
              </label>
              <select
                value={taxMode}
                onChange={(e) =>
                  setTaxMode(e.target.value === 'igst' ? 'igst' : 'cgst_sgst')
                }
                className="rounded-xl border border-coir-200 bg-white px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              >
                <option value="cgst_sgst">CGST + SGST (Intra-State)</option>
                <option value="igst">IGST (Inter-State)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                GST Rate %
              </label>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="rounded-xl border border-coir-200 bg-white px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </select>
            </div>
          </div>

          <div className="w-full space-y-1 rounded-xl bg-cream-50 p-3.5 text-sm sm:w-72">
            <div className="flex justify-between text-coir-700">
              <span>Subtotal</span>
              <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            {taxMode === 'cgst_sgst' ? (
              <>
                <div className="flex justify-between text-coir-700">
                  <span>CGST ({gstRate / 2}%)</span>
                  <span>₹{(taxAmount / 2).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-coir-700">
                  <span>SGST ({gstRate / 2}%)</span>
                  <span>₹{(taxAmount / 2).toLocaleString('en-IN')}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-coir-700">
                <span>IGST ({gstRate}%)</span>
                <span>₹{taxAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-coir-200 pt-1.5 text-base font-extrabold text-palm-900">
              <span>Grand Total</span>
              <span>₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Terms / bank details / notes..."
            className="flex-1 rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-palm-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-palm-800 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save & Preview Invoice'}
          </button>
        </div>
      </form>

      {/* Saved Invoices History */}
      <div className="overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm">
        <div className="border-b border-coir-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-coir-950">
            Saved Invoices ({invoices.length})
          </h2>
        </div>

        {invoices.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-coir-600">
            No GST invoices created yet.
          </div>
        ) : (
          <div className="divide-y divide-coir-100">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-palm-800">
                      {inv.invoiceNo}
                    </span>
                    <span className="font-bold text-coir-950">{inv.buyerName}</span>
                  </div>
                  <div className="text-xs text-coir-600">
                    {inv.date} · {inv.items.length} item(s) · GST {inv.gstRate}%
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-base font-extrabold text-palm-900">
                    ₹{inv.grandTotal.toLocaleString('en-IN')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPreviewInvoice(inv)}
                      className="inline-flex items-center gap-1 rounded-lg bg-palm-50 px-3 py-1.5 text-xs font-bold text-palm-800 hover:bg-palm-100"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print / PDF
                    </button>
                    <button
                      onClick={() => onDelete(inv.id)}
                      className="rounded-lg p-1.5 text-coir-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete invoice"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Printable Invoice Modal */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-coir-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-cream-50 shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-coir-200 bg-white px-5 py-3.5">
              <div>
                <h2 className="text-base font-bold text-coir-950">
                  Tax Invoice Preview — {previewInvoice.invoiceNo}
                </h2>
                <p className="text-xs text-coir-600">
                  Click Print / PDF and choose &ldquo;Save as PDF&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-palm-700 px-4 py-2 text-sm font-semibold text-white hover:bg-palm-800"
                >
                  <Printer className="h-4 w-4" />
                  Print / PDF
                </button>
                <button
                  onClick={() => setPreviewInvoice(null)}
                  className="rounded-xl p-2 text-coir-500 hover:bg-coir-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div id="print-area" className="overflow-y-auto p-5 sm:p-8">
              <div className="rounded-2xl border border-coir-300 bg-white p-6 text-coir-950 sm:p-8">
                {/* Brand Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-palm-800 pb-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src="/logo.png"
                      alt="Vinayaga Coir Products"
                      className="h-16 w-16 rounded-full border border-coir-200 object-contain"
                    />
                    <div>
                      <h3 className="text-xl font-extrabold text-palm-900">
                        Vinayaga Coir Products
                      </h3>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-coir-700">
                        Fibers · Ropes · Peat Blocks
                      </p>
                      <p className="mt-0.5 text-xs text-coir-600">
                        Owner: <strong>G Senthilkumar</strong>
                        {previewInvoice.companyAddress
                          ? ` · ${previewInvoice.companyAddress}`
                          : ''}
                      </p>
                      {previewInvoice.companyGstin && (
                        <p className="text-xs font-semibold text-coir-800">
                          GSTIN: {previewInvoice.companyGstin}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="inline-block rounded-lg bg-palm-100 px-3 py-1 text-xs font-bold uppercase text-palm-900">
                      Tax Invoice
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-bold text-coir-950">
                      {previewInvoice.invoiceNo}
                    </p>
                    <p className="text-xs text-coir-600">
                      Date: {previewInvoice.date}
                    </p>
                  </div>
                </div>

                {/* Bill To */}
                <div className="mt-4 rounded-xl bg-cream-50 p-3.5 text-sm">
                  <div className="text-[11px] font-bold uppercase text-coir-600">
                    Bill To
                  </div>
                  <div className="mt-0.5 font-bold text-coir-950">
                    {previewInvoice.buyerName}
                  </div>
                  {previewInvoice.buyerAddress && (
                    <div className="text-xs text-coir-700">
                      {previewInvoice.buyerAddress}
                    </div>
                  )}
                  <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-coir-700">
                    {previewInvoice.buyerPhone && (
                      <span>Phone: {previewInvoice.buyerPhone}</span>
                    )}
                    {previewInvoice.buyerGstin && (
                      <span className="font-semibold">
                        GSTIN: {previewInvoice.buyerGstin}
                      </span>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <table className="mt-5 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-y-2 border-coir-200 bg-cream-100 text-left text-xs font-bold uppercase text-coir-800">
                      <th className="px-2 py-2">#</th>
                      <th className="px-2 py-2">Description</th>
                      <th className="px-2 py-2">HSN</th>
                      <th className="px-2 py-2 text-right">Qty</th>
                      <th className="px-2 py-2 text-right">Rate</th>
                      <th className="px-2 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-coir-100">
                    {previewInvoice.items.map((it, i) => (
                      <tr key={i}>
                        <td className="px-2 py-2.5 text-coir-600">{i + 1}</td>
                        <td className="px-2 py-2.5 font-semibold text-coir-950">
                          {it.description}
                        </td>
                        <td className="px-2 py-2.5 text-xs text-coir-600">
                          {it.hsn || '—'}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          ₹{Number(it.rate).toLocaleString('en-IN')}
                        </td>
                        <td className="px-2 py-2.5 text-right font-semibold">
                          ₹{Number(it.amount).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="mt-5 flex justify-end">
                  <div className="w-64 space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-coir-700">Subtotal</span>
                      <span className="font-semibold">
                        ₹{previewInvoice.subtotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                    {previewInvoice.taxMode === 'cgst_sgst' ? (
                      <>
                        <div className="flex justify-between text-coir-700">
                          <span>CGST ({previewInvoice.gstRate / 2}%)</span>
                          <span>
                            ₹{(previewInvoice.taxAmount / 2).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between text-coir-700">
                          <span>SGST ({previewInvoice.gstRate / 2}%)</span>
                          <span>
                            ₹{(previewInvoice.taxAmount / 2).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-coir-700">
                        <span>IGST ({previewInvoice.gstRate}%)</span>
                        <span>
                          ₹{previewInvoice.taxAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t-2 border-palm-800 pt-2 text-base font-extrabold text-palm-900">
                      <span>Grand Total</span>
                      <span>
                        ₹{previewInvoice.grandTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer & Signature */}
                <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-coir-200 pt-4 text-xs text-coir-600">
                  <p className="max-w-sm">{previewInvoice.notes}</p>
                  <div className="text-center">
                    <div className="w-44 border-b border-coir-400 pb-6" />
                    <div className="mt-1 font-semibold text-coir-900">
                      For Vinayaga Coir Products (G Senthilkumar)
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
