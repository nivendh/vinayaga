import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  Layers,
  PackageCheck,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { StockItem, StockLogRecord, StockMovement } from '../types';

interface StockViewProps {
  today: string;
  stocks: StockLogRecord[];
  onAdd: (payload: {
    date: string;
    item: StockItem;
    movement: StockMovement;
    quantity: number;
    unit: string;
    partyOrSource: string;
    notes: string;
  }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const ITEM_META: Record<
  StockItem,
  { label: string; ta: string; units: string[]; defaultUnit: string }
> = {
  peat_cake: {
    label: 'Coco Peat Cake',
    ta: 'கோக்கோ பீட் கேக்',
    units: ['Blocks', 'Pcs', 'Kg'],
    defaultUnit: 'Blocks',
  },
  coir: {
    label: 'Coir',
    ta: 'காயிர்',
    units: ['Kg', 'Tons', 'Bundles'],
    defaultUnit: 'Kg',
  },
  coir_bundle: {
    label: 'Coir Bundle',
    ta: 'காயிர் கட்டு',
    units: ['Bundles', 'Pcs', 'Kg'],
    defaultUnit: 'Bundles',
  },
};

export function StockView({ today, stocks, onAdd, onDelete }: StockViewProps) {
  const [date, setDate] = useState(today);
  const [item, setItem] = useState<StockItem>('peat_cake');
  const [movement, setMovement] = useState<StockMovement>('in');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState(ITEM_META.peat_cake.defaultUnit);
  const [partyOrSource, setPartyOrSource] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [filterItem, setFilterItem] = useState<'all' | StockItem>('all');
  const [filterMove, setFilterMove] = useState<'all' | StockMovement>('all');
  const [search, setSearch] = useState('');

  const handleItemChange = (nextItem: StockItem) => {
    setItem(nextItem);
    setUnit(ITEM_META[nextItem].defaultUnit);
  };

  const summary = useMemo(() => {
    const calc = (target: StockItem) => {
      const rows = stocks.filter((s) => s.item === target);
      const totalsByUnit = new Map<
        string,
        { inQty: number; outQty: number; todayIn: number; todayOut: number }
      >();
      for (const r of rows) {
        const u = r.unit || ITEM_META[target].defaultUnit;
        const cur = totalsByUnit.get(u) || {
          inQty: 0,
          outQty: 0,
          todayIn: 0,
          todayOut: 0,
        };
        if (r.movement === 'in') {
          cur.inQty += r.quantity;
          if (r.date === today) cur.todayIn += r.quantity;
        } else {
          cur.outQty += r.quantity;
          if (r.date === today) cur.todayOut += r.quantity;
        }
        totalsByUnit.set(u, cur);
      }
      // Show primary unit even if empty
      if (totalsByUnit.size === 0) {
        totalsByUnit.set(ITEM_META[target].defaultUnit, {
          inQty: 0,
          outQty: 0,
          todayIn: 0,
          todayOut: 0,
        });
      }
      return Array.from(totalsByUnit.entries()).map(([u, v]) => ({
        unit: u,
        ...v,
        balance: Math.round((v.inQty - v.outQty) * 100) / 100,
      }));
    };

    return {
      peat_cake: calc('peat_cake'),
      coir: calc('coir'),
      coir_bundle: calc('coir_bundle'),
    };
  }, [stocks, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stocks.filter((s) => {
      const okItem = filterItem === 'all' || s.item === filterItem;
      const okMove = filterMove === 'all' || s.movement === filterMove;
      const label = ITEM_META[s.item]?.label || s.item;
      const okQuery =
        !q ||
        label.toLowerCase().includes(q) ||
        s.partyOrSource.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        s.unit.toLowerCase().includes(q);
      return okItem && okMove && okQuery;
    });
  }, [stocks, filterItem, filterMove, search]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setError('Enter a quantity greater than 0.');
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        date,
        item,
        movement,
        quantity: qty,
        unit,
        partyOrSource: partyOrSource.trim(),
        notes: notes.trim(),
      });
      setQuantity('');
      setPartyOrSource('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save stock log');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Daily Stock Monitor
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          கோக்கோ பீட் கேக், காயிர் &amp; காயிர் கட்டு ஸ்டாக் · Live closing stock balance (IN vs OUT)
        </p>
      </div>

      {/* Live Closing Balance Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Coco Peat Cake */}
        <div className="exec-card overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-800 to-teal-700 px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <Boxes className="h-6 w-6 text-emerald-100" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Coco Peat Cake
                  </h2>
                  <p className="text-xs font-medium text-emerald-100">
                    கோக்கோ பீட் கேக் · Blocks / Pcs
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-emerald-50">
                Live Stock
              </span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 p-4 sm:p-5">
            {summary.peat_cake.map((row) => (
              <div
                key={row.unit}
                className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Available Balance
                  </p>
                  <p
                    className={`text-3xl font-extrabold tabular-nums ${
                      row.balance < 0 ? 'text-rose-600' : 'text-emerald-800'
                    }`}
                  >
                    {row.balance.toLocaleString('en-IN')}{' '}
                    <span className="text-base font-bold text-slate-500">
                      {row.unit}
                    </span>
                  </p>
                </div>
                <div className="flex gap-2.5 text-xs">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <div className="font-semibold text-emerald-700">Total IN</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-900">
                      +{row.inQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2">
                    <div className="font-semibold text-rose-700">Total OUT</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-rose-800">
                      -{row.outQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Coir */}
        <div className="exec-card overflow-hidden">
          <div className="bg-gradient-to-r from-amber-700 to-orange-600 px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <Layers className="h-6 w-6 text-amber-100" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">Coir</h2>
                  <p className="text-xs font-medium text-amber-100">
                    காயிர் · Kg / Tons
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-amber-50">
                Live Stock
              </span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 p-4 sm:p-5">
            {summary.coir.map((row) => (
              <div
                key={row.unit}
                className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Available Balance
                  </p>
                  <p
                    className={`text-3xl font-extrabold tabular-nums ${
                      row.balance < 0 ? 'text-rose-600' : 'text-amber-800'
                    }`}
                  >
                    {row.balance.toLocaleString('en-IN')}{' '}
                    <span className="text-base font-bold text-slate-500">
                      {row.unit}
                    </span>
                  </p>
                </div>
                <div className="flex gap-2.5 text-xs">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <div className="font-semibold text-emerald-700">Total IN</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-900">
                      +{row.inQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2">
                    <div className="font-semibold text-rose-700">Total OUT</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-rose-800">
                      -{row.outQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Coir Bundle */}
        <div className="exec-card overflow-hidden">
          <div className="bg-gradient-to-r from-sky-700 to-indigo-700 px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <PackageCheck className="h-6 w-6 text-sky-100" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Coir Bundle
                  </h2>
                  <p className="text-xs font-medium text-sky-100">
                    காயிர் கட்டு · Bundles / Pcs
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-sky-50">
                Live Stock
              </span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 p-4 sm:p-5">
            {summary.coir_bundle.map((row) => (
              <div
                key={row.unit}
                className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Available Balance
                  </p>
                  <p
                    className={`text-3xl font-extrabold tabular-nums ${
                      row.balance < 0 ? 'text-rose-600' : 'text-sky-800'
                    }`}
                  >
                    {row.balance.toLocaleString('en-IN')}{' '}
                    <span className="text-base font-bold text-slate-500">
                      {row.unit}
                    </span>
                  </p>
                </div>
                <div className="flex gap-2.5 text-xs">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <div className="font-semibold text-emerald-700">Total IN</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-900">
                      +{row.inQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2">
                    <div className="font-semibold text-rose-700">Total OUT</div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-rose-800">
                      -{row.outQty.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Stock Movement Form */}
      <form onSubmit={handleSubmit} className="exec-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-base font-bold text-slate-900">
            Update Daily Stock · ஸ்டாக் பதிவு
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMovement('in')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                movement === 'in'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownCircle className="h-3.5 w-3.5" />
              Stock IN (Produced)
            </button>
            <button
              type="button"
              onClick={() => setMovement('out')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                movement === 'out'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpCircle className="h-3.5 w-3.5" />
              Stock OUT (Dispatched)
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Item Toggle */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:max-w-2xl sm:grid-cols-3">
          {(['peat_cake', 'coir', 'coir_bundle'] as StockItem[]).map((k) => {
            const active = item === k;
            const meta = ITEM_META[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => handleItemChange(k)}
                className={`rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.98] ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/15'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">{meta.label}</div>
                <div className="text-[11px] font-medium text-slate-500">{meta.ta}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Date *
            </span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Quantity *
            </span>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              placeholder="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Unit
            </span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {ITEM_META[item].units.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              {movement === 'in' ? 'Source / Shift (optional)' : 'Buyer / Party (optional)'}
            </span>
            <input
              type="text"
              placeholder={movement === 'in' ? 'e.g. Daily production' : 'e.g. Export buyer'}
              value={partyOrSource}
              onChange={(e) => setPartyOrSource(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Notes (optional)
            </span>
            <input
              type="text"
              placeholder="e.g. 5kg blocks, moisture ok..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 ${
              movement === 'in'
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            <Plus className="h-4 w-4" />
            {saving
              ? 'Saving...'
              : movement === 'in'
              ? 'Add Stock IN'
              : 'Record Stock OUT'}
          </button>
        </div>
      </form>

      {/* Movement History */}
      <div className="exec-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="text-base font-extrabold text-slate-900">
            Stock Register ({filtered.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search party / note..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <select
              value={filterItem}
              onChange={(e) => setFilterItem(e.target.value as 'all' | StockItem)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">All Items</option>
              <option value="peat_cake">Coco Peat Cake</option>
              <option value="coir">Coir</option>
              <option value="coir_bundle">Coir Bundle</option>
            </select>
            <select
              value={filterMove}
              onChange={(e) => setFilterMove(e.target.value as 'all' | StockMovement)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="all">IN &amp; OUT</option>
              <option value="in">IN Only</option>
              <option value="out">OUT Only</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              No stock entries yet. Add today&apos;s production or dispatch above.
            </div>
          ) : (
            filtered.map((s) => {
              const isIn = s.movement === 'in';
              return (
                <div key={s.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isIn
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {isIn ? 'IN' : 'OUT'}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {ITEM_META[s.item]?.label || s.item}
                      </span>
                      <span className="text-[11px] text-slate-400">{s.date}</span>
                    </div>
                    {(s.partyOrSource || s.notes) && (
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {[s.partyOrSource, s.notes].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        isIn ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {isIn ? '+' : '-'}
                      {s.quantity.toLocaleString('en-IN')} {s.unit}
                    </span>
                    <button
                      onClick={() => {
                        if (confirm(`Delete stock log ${s.id}?`)) onDelete(s.id);
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete stock entry"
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
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-white text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Party / Source</th>
                <th className="px-5 py-3 text-right">Quantity</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No stock entries yet. Add today&apos;s production or dispatch above.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const isIn = s.movement === 'in';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 tabular-nums text-slate-600">
                        <div>{s.date}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {s.id}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {ITEM_META[s.item]?.label || s.item}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isIn
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {isIn ? 'Stock IN' : 'Stock OUT'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-800">{s.partyOrSource || '—'}</div>
                        {s.notes && (
                          <div className="text-xs text-slate-500">{s.notes}</div>
                        )}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-extrabold tabular-nums ${
                          isIn ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {s.quantity.toLocaleString('en-IN')} {s.unit}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => {
                            if (confirm(`Delete stock log ${s.id}?`)) onDelete(s.id);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Delete stock entry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
