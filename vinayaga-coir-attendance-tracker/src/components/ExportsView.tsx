import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  IndianRupee,
  Plus,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import { ExportRecord, ExportType } from '../types';

interface ExportsViewProps {
  today: string;
  exportsList: ExportRecord[];
  onAdd: (payload: Partial<ExportRecord>) => Promise<void>;
  onMarkPaid: (id: string, totalAmount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const EXPORT_TYPES: Array<{ value: ExportType; label: string; ta: string }> = [
  { value: 'peat_cake', label: 'Peat Cake Export', ta: 'பீட் கேக்' },
  { value: 'panji_kattu', label: 'Panji Kattu Export', ta: 'பஞ்சு கட்டு' },
  { value: 'coir', label: 'Coir Export', ta: 'கயிறு / நார்' },
];

export function ExportsView({
  today,
  exportsList,
  onAdd,
  onMarkPaid,
  onDelete,
}: ExportsViewProps) {
  const [exportType, setExportType] = useState<ExportType>('peat_cake');
  const [filterType, setFilterType] = useState<'all' | ExportType>('all');
  const [date, setDate] = useState(today);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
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
    return exportsList.filter((ex) => {
      if (filterType !== 'all' && ex.exportType !== filterType) return false;
      if (!q) return true;
      return (
        ex.buyerName.toLowerCase().includes(q) ||
        ex.buyerPhone.includes(q) ||
        ex.notes.toLowerCase().includes(q) ||
        ex.date.includes(q)
      );
    });
  }, [exportsList, filterType, search]);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, ex) => ({
          total: acc.total + ex.totalAmount,
          paid: acc.paid + ex.paidAmount,
          balance: acc.balance + ex.balanceAmount,
        }),
        { total: 0, paid: 0, balance: 0 }
      ),
    [filtered]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!buyerName.trim()) {
      setError('Buyer / Party name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdd({
        date,
        exportType,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        quantity: Number(quantity) || 0,
        unit,
        rate: Number(rate) || 0,
        totalAmount: computedTotal,
        paidAmount: Number(paidAmount) || 0,
        notes: notes.trim(),
      });
      setBuyerName('');
      setBuyerPhone('');
      setQuantity('');
      setRate('');
      setPaidAmount('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save export.');
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeMeta = (t: ExportType) =>
    EXPORT_TYPES.find((x) => x.value === t) || EXPORT_TYPES[2];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-coir-950">
          ஏற்றுமதி · Exports Tracker
        </h1>
        <p className="mt-1 text-sm text-coir-600">
          Peat Cake Export · Panji Kattu Export · Coir Export
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-palm-200 bg-palm-50/80 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-palm-800">
            Total Export
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-palm-900 sm:text-2xl">
            ₹{totals.total.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-coir-200 bg-cream-50 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-coir-700">
            Received
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-coir-950 sm:text-2xl">
            ₹{totals.paid.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Pending Due
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-amber-700 sm:text-2xl">
            ₹{totals.balance.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Add Export Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-coir-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-coir-950">
            <Truck className="h-4 w-4 text-palm-700" />
            New Export Entry / புதிய ஏற்றுமதி
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {EXPORT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setExportType(t.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  exportType === t.value
                    ? 'bg-palm-700 text-white shadow-sm'
                    : 'border border-coir-200 bg-cream-50 text-coir-800 hover:bg-coir-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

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
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Buyer / Party Name *
            </label>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Party or Company name"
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
                placeholder="15"
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-coir-200 bg-white px-2.5 py-2 text-sm focus:border-palm-600 focus:outline-none"
              >
                <option value="Tons">Tons</option>
                <option value="Bales">Bales</option>
                <option value="Blocks">Blocks</option>
                <option value="Kg">Kg</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Rate (₹)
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
                placeholder="12000"
                className="w-full rounded-xl border border-coir-200 py-2 pl-8 pr-3 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Received Now (₹)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={`Total: ₹${computedTotal.toLocaleString('en-IN')}`}
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Vehicle / Container / Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Destination, lorry no..."
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-coir-100 pt-3.5">
          <div className="text-sm font-semibold text-coir-900">
            Total: <span className="text-palm-800">₹{computedTotal.toLocaleString('en-IN')}</span>
            {computedTotal > 0 && (
              <span className="ml-3 text-xs text-amber-700">
                Pending: ₹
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
            {submitting ? 'Saving...' : 'Save Export'}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-coir-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setFilterType('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              filterType === 'all' ? 'bg-palm-700 text-white' : 'text-coir-700'
            }`}
          >
            All
          </button>
          {EXPORT_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setFilterType(t.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                filterType === t.value ? 'bg-palm-700 text-white' : 'text-coir-700'
              }`}
            >
              {t.ta}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-coir-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search buyer, date..."
            className="w-full rounded-xl border border-coir-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-palm-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-10 text-center text-sm text-coir-600">
            No export records yet.
          </div>
        ) : (
          filtered.map((ex) => {
            const meta = getTypeMeta(ex.exportType);
            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex rounded-full bg-palm-100 px-2.5 py-0.5 text-[10px] font-bold text-palm-800">
                      {meta.label}
                    </span>
                    <div className="mt-1 text-base font-bold text-coir-950">
                      {ex.buyerName}
                    </div>
                    <div className="text-xs text-coir-600">
                      {ex.date} · {ex.quantity} {ex.unit} × ₹{ex.rate}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-extrabold text-palm-900">
                      ₹{ex.totalAmount.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-coir-100 pt-2.5">
                  {ex.balanceAmount > 0 ? (
                    <button
                      onClick={() => onMarkPaid(ex.id, ex.totalAmount)}
                      className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                    >
                      Due ₹{ex.balanceAmount.toLocaleString('en-IN')} · Mark Received
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-palm-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Fully Received
                    </span>
                  )}
                  <button
                    onClick={() => onDelete(ex.id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-coir-100 text-sm">
            <thead className="bg-cream-100 text-left text-xs font-semibold uppercase tracking-wide text-coir-700">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Export Type</th>
                <th className="px-4 py-3">Buyer / Party</th>
                <th className="px-4 py-3">Qty &amp; Rate</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Pending</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-coir-600">
                    No export records yet.
                  </td>
                </tr>
              ) : (
                filtered.map((ex) => {
                  const meta = getTypeMeta(ex.exportType);
                  return (
                    <tr key={ex.id} className="hover:bg-cream-50">
                      <td className="px-4 py-3 text-coir-800">{ex.date}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-palm-100 px-2.5 py-0.5 text-xs font-bold text-palm-800">
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-coir-950">{ex.buyerName}</div>
                        <div className="text-xs text-coir-600">{ex.buyerPhone || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-coir-800">
                        {ex.quantity} {ex.unit} × ₹{ex.rate}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-palm-900">
                        ₹{ex.totalAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700">
                        {ex.balanceAmount > 0 ? `₹${ex.balanceAmount.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {ex.balanceAmount > 0 && (
                            <button
                              onClick={() => onMarkPaid(ex.id, ex.totalAmount)}
                              className="rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-semibold text-palm-800"
                            >
                              Mark Received
                            </button>
                          )}
                          <button
                            onClick={() => onDelete(ex.id)}
                            className="rounded-lg p-1.5 text-coir-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
