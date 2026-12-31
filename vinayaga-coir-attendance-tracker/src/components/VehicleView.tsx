import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Fuel,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { VehicleCategory, VehicleLogRecord } from '../types';

interface VehicleViewProps {
  today: string;
  logs: VehicleLogRecord[];
  onAdd: (payload: Partial<VehicleLogRecord>) => Promise<void>;
  onMarkPaid: (id: string, totalAmount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function VehicleView({
  today,
  logs,
  onAdd,
  onMarkPaid,
  onDelete,
}: VehicleViewProps) {
  const [category, setCategory] = useState<VehicleCategory>('diesel');
  const [filterCat, setFilterCat] = useState<'all' | VehicleCategory>('all');
  const [date, setDate] = useState(today);
  const [vehicleNo, setVehicleNo] = useState('');
  const [liters, setLiters] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [workshopOrBunk, setWorkshopOrBunk] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [payStatus, setPayStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (filterCat !== 'all' && l.category !== filterCat) return false;
      if (!q) return true;
      return (
        l.vehicleNo.toLowerCase().includes(q) ||
        l.serviceType.toLowerCase().includes(q) ||
        l.workshopOrBunk.toLowerCase().includes(q) ||
        l.date.includes(q)
      );
    });
  }, [logs, filterCat, search]);

  const dieselTotal = logs
    .filter((l) => l.category === 'diesel')
    .reduce((s, l) => s + l.totalAmount, 0);
  const serviceTotal = logs
    .filter((l) => l.category === 'service')
    .reduce((s, l) => s + l.totalAmount, 0);
  const balanceTotal = logs.reduce((s, l) => s + l.balanceAmount, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!vehicleNo.trim()) {
      setError('Vehicle number is required.');
      return;
    }
    const amt = Number(totalAmount) || 0;
    if (amt <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdd({
        date,
        category,
        vehicleNo: vehicleNo.trim().toUpperCase(),
        liters: category === 'diesel' ? Number(liters) || 0 : 0,
        serviceType: category === 'service' ? serviceType.trim() : '',
        workshopOrBunk: workshopOrBunk.trim(),
        totalAmount: amt,
        paidAmount:
          payStatus === 'Pending'
            ? 0
            : paidAmount === ''
            ? amt
            : Number(paidAmount) || 0,
        notes: notes.trim(),
      });
      setVehicleNo('');
      setLiters('');
      setServiceType('');
      setWorkshopOrBunk('');
      setTotalAmount('');
      setPaidAmount('');
      setPayStatus('Paid');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save vehicle log.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-coir-950">
          வண்டி டீசல் &amp; சர்வீசஸ் · Vehicle Expenses
        </h1>
        <p className="mt-1 text-sm text-coir-600">
          Track lorry / tractor diesel fuel &amp; repair service bills
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-coir-200 bg-cream-50 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-coir-600">
            Diesel / டீசல்
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-coir-950 sm:text-2xl">
            ₹{dieselTotal.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-palm-200 bg-palm-50/70 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-palm-800">
            Services / சர்வீஸ்
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-palm-800 sm:text-2xl">
            ₹{serviceTotal.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-sm sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Credit Balance
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-amber-700 sm:text-2xl">
            ₹{balanceTotal.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-coir-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-coir-950">
            Add Vehicle Entry / புதிய பதிவு
          </h2>
          <div className="inline-flex rounded-xl border border-coir-200 bg-cream-50 p-1">
            <button
              type="button"
              onClick={() => setCategory('diesel')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                category === 'diesel'
                  ? 'bg-coir-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              <Fuel className="h-3.5 w-3.5" />
              வண்டி டீசல் (Diesel)
            </button>
            <button
              type="button"
              onClick={() => setCategory('service')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                category === 'service'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              வண்டி சர்வீசஸ் (Service)
            </button>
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
              Vehicle No * / வண்டி எண்
            </label>
            <input
              type="text"
              required
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value)}
              placeholder="e.g. TN 41 AB 1234"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm uppercase focus:border-palm-600 focus:outline-none"
            />
          </div>

          {category === 'diesel' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Liters / லிட்டர்
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                placeholder="50"
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Service Details / சர்வீஸ் விவரம்
              </label>
              <input
                type="text"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                placeholder="Oil change, Tyre, Brake..."
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              {category === 'diesel' ? 'Fuel Bunk / பங்க்' : 'Workshop / ஒர்க்ஷாப்'}
            </label>
            <input
              type="text"
              value={workshopOrBunk}
              onChange={(e) => setWorkshopOrBunk(e.target.value)}
              placeholder={category === 'diesel' ? 'IndianOil' : 'Sri Murugan Auto'}
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Total Bill (₹) *
            </label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder="4500"
              className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-coir-800">
              Payment Status / நிலை
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-coir-200 bg-cream-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setPayStatus('Paid');
                  setPaidAmount('');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  payStatus === 'Paid'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-coir-700 hover:text-coir-950'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Paid
              </button>
              <button
                type="button"
                onClick={() => {
                  setPayStatus('Pending');
                  setPaidAmount('0');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  payStatus === 'Pending'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-coir-700 hover:text-coir-950'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                Unpaid / கடன்
              </button>
            </div>
          </div>

          {payStatus === 'Paid' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Paid Now (₹) — blank = full
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="Full paid"
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
          )}

          <div className="sm:col-span-2 flex items-end gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-coir-800">
                Notes / குறிப்பு
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Driver name or trip details..."
                className="w-full rounded-xl border border-coir-200 px-3 py-2 text-sm focus:border-palm-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-palm-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-palm-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </form>

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-coir-200 bg-white p-1 shadow-sm">
          {(['all', 'diesel', 'service'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                filterCat === cat
                  ? 'bg-palm-700 text-white'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              {cat === 'all' ? 'All' : cat === 'diesel' ? 'Diesel' : 'Services'}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-coir-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vehicle no, bunk..."
            className="w-full rounded-xl border border-coir-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-palm-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-10 text-center text-sm text-coir-600">
            No vehicle records yet.
          </div>
        ) : (
          filtered.map((l) => (
            <div
              key={l.id}
              className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-coir-950">{l.vehicleNo}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        l.category === 'diesel'
                          ? 'bg-coir-100 text-coir-800'
                          : 'bg-palm-100 text-palm-800'
                      }`}
                    >
                      {l.category}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-coir-600">
                    {l.date}
                    {l.liters > 0 ? ` · ${l.liters} L` : ''}
                    {l.serviceType ? ` · ${l.serviceType}` : ''}
                    {l.workshopOrBunk ? ` · ${l.workshopOrBunk}` : ''}
                  </div>
                </div>
                <span className="text-base font-bold text-coir-950">
                  ₹{l.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-coir-100 pt-2.5">
                {l.balanceAmount > 0 ? (
                  <button
                    onClick={() => onMarkPaid(l.id, l.totalAmount)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                  >
                    Bal ₹{l.balanceAmount.toLocaleString('en-IN')} · Mark Paid
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-palm-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Paid
                  </span>
                )}
                <button
                  onClick={() => onDelete(l.id)}
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600"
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
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Vehicle No</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-coir-600">
                    No vehicle records yet.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 text-coir-800">{l.date}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          l.category === 'diesel'
                            ? 'bg-coir-100 text-coir-800'
                            : 'bg-palm-100 text-palm-800'
                        }`}
                      >
                        {l.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-coir-950">{l.vehicleNo}</td>
                    <td className="px-4 py-3 text-coir-700">
                      {l.category === 'diesel'
                        ? `${l.liters} L${l.workshopOrBunk ? ` · ${l.workshopOrBunk}` : ''}`
                        : `${l.serviceType || 'Service'}${l.workshopOrBunk ? ` · ${l.workshopOrBunk}` : ''}`}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-coir-950">
                      ₹{l.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-700">
                      {l.balanceAmount > 0 ? `₹${l.balanceAmount.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {l.balanceAmount > 0 && (
                          <button
                            onClick={() => onMarkPaid(l.id, l.totalAmount)}
                            className="rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-semibold text-palm-800"
                          >
                            Pay Full
                          </button>
                        )}
                        <button
                          onClick={() => onDelete(l.id)}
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
