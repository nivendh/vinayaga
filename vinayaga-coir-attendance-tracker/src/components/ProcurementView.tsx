import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  IndianRupee,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ProcurementRecord } from '../types';

interface ProcurementViewProps {
  today: string;
  procurements: ProcurementRecord[];
  onAdd: (payload: Partial<ProcurementRecord>) => Promise<void>;
  onMarkPaid: (id: string, totalAmount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ProcurementView({
  today,
  procurements,
  onAdd,
  onMarkPaid,
  onDelete,
}: ProcurementViewProps) {
  const [date, setDate] = useState(today);
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [place, setPlace] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('Tons');
  const [rate, setRate] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const computedTotal = useMemo(() => {
    const q = Number(quantity) || 0;
    const r = Number(rate) || 0;
    return Math.round(q * r * 100) / 100;
  }, [quantity, rate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return procurements;
    return procurements.filter(
      (p) =>
        p.supplierName.toLowerCase().includes(q) ||
        p.place.toLowerCase().includes(q) ||
        p.supplierPhone.includes(q) ||
        p.date.includes(q)
    );
  }, [procurements, search]);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, p) => ({
          total: acc.total + (Number(p.totalAmount) || 0),
          paid: acc.paid + (Number(p.paidAmount) || 0),
          balance: acc.balance + (Number(p.balanceAmount) || 0),
        }),
        { total: 0, paid: 0, balance: 0 }
      ),
    [filtered]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!supplierName.trim()) {
      setError('Supplier name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdd({
        date,
        supplierName: supplierName.trim(),
        supplierPhone: supplierPhone.trim(),
        place: place.trim(),
        quantity: Number(quantity) || 0,
        unit,
        rate: Number(rate) || 0,
        totalAmount: computedTotal,
        paidAmount: Number(paidAmount) || 0,
        notes: notes.trim(),
      });
      setSupplierName('');
      setSupplierPhone('');
      setPlace('');
      setQuantity('');
      setRate('');
      setPaidAmount('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-coir-950">
          மட்ட கொழுமுதல் · Husk Purchase
        </h1>
        <p className="mt-1 text-sm text-coir-600">
          Coconut husk procurement, supplier credit &amp; balance tracking
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-coir-200 bg-cream-50 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-coir-600">
            Total Purchase
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-coir-950 sm:text-2xl">
            ₹{totals.total.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-palm-200 bg-palm-50/70 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-palm-800">
            Paid
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-palm-800 sm:text-2xl">
            ₹{totals.paid.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Balance Due
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-amber-700 sm:text-2xl">
            ₹{totals.balance.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-coir-200 bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-coir-950">
          <Package className="h-4 w-4 text-coir-700" />
          New Husk Entry / புதிய மட்ட கொழுமுதல்
        </h2>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Date / தேதி
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Supplier Name * / வியாபாரி பெயர்
            </label>
            <input
              type="text"
              required
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="e.g. Murugan"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Phone / போன்
            </label>
            <input
              type="text"
              value={supplierPhone}
              onChange={(e) => setSupplierPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Place / ஊர்
            </label>
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="e.g. Pollachi"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Qty / அளவு
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="10"
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-coir-200 bg-white px-2.5 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
              >
                <option value="Tons">Tons</option>
                <option value="Loads">Loads</option>
                <option value="Nos">Nos</option>
                <option value="Kg">Kg</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Rate (₹) / விலை
            </label>
            <div className="relative">
              <IndianRupee className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-coir-400" />
              <input
                type="number"
                min="0"
                step="any"
                required
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="2500"
                className="w-full rounded-xl border border-coir-200 py-2 pl-8 pr-3 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Paid Now (₹) / கொடுத்தது
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={`Total: ₹${computedTotal.toLocaleString('en-IN')}`}
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Notes / குறிப்பு
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note..."
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm text-coir-950 focus:border-palm-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-coir-100 pt-3.5">
          <div className="text-sm font-semibold text-coir-900">
            Total: <span className="text-palm-800">₹{computedTotal.toLocaleString('en-IN')}</span>
            {computedTotal > 0 && (
              <span className="ml-3 text-xs text-amber-700">
                Balance: ₹
                {Math.max(0, computedTotal - (Number(paidAmount) || 0)).toLocaleString('en-IN')}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-palm-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-palm-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {submitting ? 'Saving...' : 'Save Purchase'}
          </button>
        </div>
      </form>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-coir-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search supplier, place, phone..."
          className="w-full rounded-xl border border-coir-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-palm-600 focus:outline-none"
        />
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-10 text-center text-sm text-coir-600">
            No husk purchase records yet.
          </div>
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-coir-950">
                    {p.supplierName}
                  </div>
                  <div className="text-xs text-coir-600">
                    {p.date} {p.place ? `· ${p.place}` : ''}{' '}
                    {p.supplierPhone ? `· ${p.supplierPhone}` : ''}
                  </div>
                </div>
                <span className="rounded-lg bg-coir-100 px-2.5 py-1 text-xs font-bold text-coir-900">
                  {p.quantity} {p.unit}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-cream-50 p-2.5 text-center text-xs">
                <div>
                  <div className="text-[10px] text-coir-500">Total</div>
                  <div className="font-bold text-coir-950">
                    ₹{p.totalAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-palm-700">Paid</div>
                  <div className="font-bold text-palm-800">
                    ₹{p.paidAmount.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-amber-700">Balance</div>
                  <div className="font-bold text-amber-700">
                    ₹{p.balanceAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                {p.balanceAmount > 0 ? (
                  <button
                    onClick={() => onMarkPaid(p.id, p.totalAmount)}
                    className="inline-flex items-center gap-1 rounded-lg bg-palm-50 px-3 py-1.5 text-xs font-semibold text-palm-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Fully Paid
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-palm-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Fully Paid
                  </span>
                )}
                <button
                  onClick={() => onDelete(p.id)}
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-coir-100 text-sm">
            <thead className="bg-cream-100 text-left text-xs font-semibold uppercase tracking-wide text-coir-700">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Supplier &amp; Place</th>
                <th className="px-4 py-3">Qty &amp; Rate</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-coir-600">
                    No husk purchase records yet.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 text-coir-800">{p.date}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-coir-950">{p.supplierName}</div>
                      <div className="text-xs text-coir-600">
                        {p.place || '—'} {p.supplierPhone ? `· ${p.supplierPhone}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-coir-800">
                      {p.quantity} {p.unit} × ₹{p.rate}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-coir-950">
                      ₹{p.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-palm-700">
                      ₹{p.paidAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-700">
                      ₹{p.balanceAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {p.balanceAmount > 0 && (
                          <button
                            onClick={() => onMarkPaid(p.id, p.totalAmount)}
                            className="rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-semibold text-palm-800 hover:bg-palm-100"
                          >
                            Pay Full
                          </button>
                        )}
                        <button
                          onClick={() => onDelete(p.id)}
                          className="rounded-lg p-1.5 text-coir-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
