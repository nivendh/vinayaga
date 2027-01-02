import { FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  IndianRupee,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Receipt,
  Search,
  Trash2,
  Truck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { DailyExpenseRecord, ExpenseCategory, Worker } from '../types';

const DEFAULT_OWNER_PHONE = '9443408684';
const OWNER_PHONE_KEY = 'vcp_owner_whatsapp_v1';

interface ExpensesViewProps {
  today: string;
  workers: Worker[];
  expenses: DailyExpenseRecord[];
  onAdd: (payload: {
    date: string;
    category: string;
    description: string;
    amount: number;
    paidTo: string;
    workerId?: string;
    paymentStatus: 'Paid' | 'Pending';
    notes: string;
  }) => Promise<void>;
  onUpdateStatus: (id: string, paymentStatus: 'Paid' | 'Pending') => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORIES: Array<{
  id: ExpenseCategory;
  ta: string;
  icon: typeof Zap;
  badge: string;
  pillActive: string;
}> = [
  {
    id: 'EB / Electricity',
    ta: 'மின்சாரம்',
    icon: Zap,
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    pillActive: 'bg-amber-600 text-white border-amber-600 shadow-sm',
  },
  {
    id: 'Tea & Snacks',
    ta: 'டீ / சிற்றுண்டி',
    icon: Coffee,
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
    pillActive: 'bg-orange-600 text-white border-orange-600 shadow-sm',
  },
  {
    id: 'Wages / Coolie',
    ta: 'கூலி',
    icon: Users,
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    pillActive: 'bg-emerald-700 text-white border-emerald-700 shadow-sm',
  },
  {
    id: 'Daily Salary',
    ta: 'தினசரி சம்பளம்',
    icon: IndianRupee,
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    pillActive: 'bg-teal-700 text-white border-teal-700 shadow-sm',
  },
  {
    id: 'Transport',
    ta: 'போக்குவரத்து',
    icon: Truck,
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    pillActive: 'bg-sky-700 text-white border-sky-700 shadow-sm',
  },
  {
    id: 'Machine Repair',
    ta: 'இயந்திர பழுது',
    icon: Wrench,
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    pillActive: 'bg-rose-700 text-white border-rose-700 shadow-sm',
  },
  {
    id: 'Other',
    ta: 'இதர செலவு',
    icon: MoreHorizontal,
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    pillActive: 'bg-slate-800 text-white border-slate-800 shadow-sm',
  },
];

function getCatMeta(category: string) {
  return (
    CATEGORIES.find((c) => c.id.toLowerCase() === category.toLowerCase()) ||
    CATEGORIES[CATEGORIES.length - 1]
  );
}

export function ExpensesView({
  today,
  workers,
  expenses,
  onAdd,
  onUpdateStatus,
  onDelete,
}: ExpensesViewProps) {
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory>('EB / Electricity');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [filterCat, setFilterCat] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Paid'>('All');
  const [filterMonth, setFilterMonth] = useState(today.slice(0, 7));
  const [search, setSearch] = useState('');

  const stats = useMemo(() => {
    const todayTotal = expenses
      .filter((e) => e.date === today)
      .reduce((acc, e) => acc + e.amount, 0);
    const pendingList = expenses.filter((e) => e.paymentStatus === 'Pending');
    const pendingTotal = pendingList.reduce((acc, e) => acc + e.amount, 0);
    const monthList = expenses.filter((e) =>
      filterMonth ? e.date.startsWith(filterMonth) : true
    );
    const monthTotal = monthList.reduce((acc, e) => acc + e.amount, 0);
    const allTotal = expenses.reduce((acc, e) => acc + e.amount, 0);

    const byCat = new Map<string, number>();
    for (const e of monthList) {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount);
    }
    let topCat = '—';
    let topAmt = 0;
    byCat.forEach((val, key) => {
      if (val > topAmt) {
        topAmt = val;
        topCat = key;
      }
    });

    return {
      todayTotal,
      pendingTotal,
      pendingCount: pendingList.length,
      pendingList,
      monthTotal,
      allTotal,
      monthCount: monthList.length,
      topCat,
      topAmt,
    };
  }, [expenses, today, filterMonth]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      const okMonth = !filterMonth || e.date.startsWith(filterMonth);
      const okCat = filterCat === 'All' || e.category === filterCat;
      const st = e.paymentStatus === 'Pending' ? 'Pending' : 'Paid';
      const okStatus = filterStatus === 'All' || st === filterStatus;
      const okQuery =
        !q ||
        e.description.toLowerCase().includes(q) ||
        e.paidTo.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q);
      return okMonth && okCat && okStatus && okQuery;
    });
  }, [expenses, filterMonth, filterCat, filterStatus, search]);

  const sendPendingWhatsApp = () => {
    let rawPhone = DEFAULT_OWNER_PHONE;
    try {
      rawPhone = localStorage.getItem(OWNER_PHONE_KEY) || DEFAULT_OWNER_PHONE;
    } catch {
      // ignore
    }
    const digits = rawPhone.replace(/\D/g, '');
    const phone = digits.length === 10 ? `91${digits}` : digits || `91${DEFAULT_OWNER_PHONE}`;
    const lines = [
      `*VINAYAGA COIR PRODUCTS*`,
      `Pending / Unpaid Bills (கொடுக்க வேண்டியது)`,
      `To: G Senthilkumar (Owner)`,
      ``,
      ...stats.pendingList.map(
        (p, i) =>
          `${i + 1}. ${p.category}${p.description ? ` (${p.description})` : ''} — ₹${p.amount.toLocaleString('en-IN')}${p.paidTo ? ` | ${p.paidTo}` : ''} [${p.date}]`
      ),
      ``,
      `*Total Pending: ₹${stats.pendingTotal.toLocaleString('en-IN')}*`,
    ];
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        date,
        category,
        description: description.trim(),
        amount: amt,
        paidTo: paidTo.trim(),
        workerId: category === 'Daily Salary' && workerId ? workerId : undefined,
        paymentStatus,
        notes: notes.trim(),
      });
      setDescription('');
      setAmount('');
      setPaidTo('');
      setWorkerId('');
      setPaymentStatus('Paid');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Daily Expenses
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            தினசரி செலவுகள் · EB, Tea &amp; Snacks, Wages/Coolie, Transport &amp; Repairs
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
          <span>Month:</span>
          <input
            type="month"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="bg-transparent font-bold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="exec-card relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-rose-500" />
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Today Spent
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-rose-600">
            ₹{stats.todayTotal.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">{today}</p>
        </div>

        <div className="exec-card relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
              Pending / கடன்
            </p>
            {stats.pendingCount > 0 && (
              <button
                type="button"
                onClick={sendPendingWhatsApp}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                title="Send pending bills to Owner on WhatsApp"
              >
                <MessageCircle className="h-3 w-3" />
                Send
              </button>
            )}
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-amber-600">
            ₹{stats.pendingTotal.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            {stats.pendingCount} unpaid bill{stats.pendingCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="exec-card relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            This Month
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
            ₹{stats.monthTotal.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            {stats.monthCount} entries
          </p>
        </div>

        <div className="exec-card relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-slate-700" />
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            All-Time Total
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">
            ₹{stats.allTotal.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            {expenses.length} records
          </p>
        </div>
      </div>

      {/* Add Expense Form */}
      <form onSubmit={handleSubmit} className="exec-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Receipt className="h-5 w-5 text-emerald-700" />
            Add Daily Expense · புதிய செலவு
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setPaymentStatus('Paid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                paymentStatus === 'Paid'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Paid (கொடுத்தது)
            </button>
            <button
              type="button"
              onClick={() => setPaymentStatus('Pending')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                paymentStatus === 'Pending'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Unpaid / கடன்
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Touch-Friendly Category Pills */}
        <div className="mt-4">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Category · வகை
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition active:scale-[0.98] ${
                    active
                      ? cat.pillActive
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate">{cat.id}</div>
                    <div
                      className={`truncate text-[10px] font-medium ${
                        active ? 'text-white/85' : 'text-slate-400'
                      }`}
                    >
                      {cat.ta}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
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
              Amount (₹) *
            </span>
            <div className="relative">
              <IndianRupee className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Description / Detail
            </span>
            <input
              type="text"
              placeholder="e.g. Morning tea, belt repair..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>

          {category === 'Daily Salary' ? (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-emerald-700">
                Worker Name (Auto-deducts Salary)
              </span>
              <select
                value={workerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setWorkerId(id);
                  const w = workers.find((x) => x.id === id);
                  if (w) setPaidTo(w.name);
                }}
                className="w-full rounded-xl border border-emerald-300 bg-emerald-50/50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                <option value="">-- Select worker (optional) --</option>
                {workers
                  .filter((w) => w.status === 'Active')
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.id})
                    </option>
                  ))}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">
                Paid To (optional)
              </span>
              <input
                type="text"
                placeholder="Shop / Person name"
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </label>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Notes (optional)
            </span>
            <input
              type="text"
              placeholder="Extra remark..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Expense'}
          </button>
        </div>
      </form>

      {/* Filters & History */}
      <div className="exec-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <h2 className="text-base font-extrabold text-slate-900">
            Expense History ({filtered.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expense..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'All' | 'Pending' | 'Paid')
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending / Unpaid</option>
              <option value="Paid">Paid</option>
            </select>
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              No expense entries found for this filter.
            </div>
          ) : (
            filtered.map((exp) => {
              const meta = getCatMeta(exp.category);
              const isPending = exp.paymentStatus === 'Pending';
              return (
                <div key={exp.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                      >
                        {exp.category}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isPending
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isPending ? 'Pending / கடன்' : 'Paid'}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {exp.date}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-slate-900">
                      {exp.description || exp.paidTo || exp.category}
                    </p>
                    {(exp.paidTo || exp.notes) && (
                      <p className="truncate text-xs text-slate-500">
                        {[exp.paidTo, exp.notes].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        isPending ? 'text-amber-600' : 'text-rose-600'
                      }`}
                    >
                      ₹{exp.amount.toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center gap-1">
                      {isPending && (
                        <button
                          onClick={() => onUpdateStatus(exp.id, 'Paid')}
                          className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm(`Delete expense ${exp.id} (₹${exp.amount})?`)) {
                            onDelete(exp.id);
                          }
                        }}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Paid To</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No expense entries found for this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((exp) => {
                  const meta = getCatMeta(exp.category);
                  const isPending = exp.paymentStatus === 'Pending';
                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 tabular-nums text-slate-600">
                        <div>{exp.date}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {exp.id}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badge}`}
                        >
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {exp.description || '—'}
                        </div>
                        {exp.notes && (
                          <div className="text-xs text-slate-500">{exp.notes}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {exp.paidTo || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isPending
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isPending ? 'Pending / கடன்' : 'Paid'}
                        </span>
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-extrabold tabular-nums ${
                          isPending ? 'text-amber-600' : 'text-rose-600'
                        }`}
                      >
                        ₹{exp.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isPending && (
                            <button
                              onClick={() => onUpdateStatus(exp.id, 'Paid')}
                              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (confirm(`Delete expense ${exp.id} (₹${exp.amount})?`)) {
                                onDelete(exp.id);
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete expense"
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
