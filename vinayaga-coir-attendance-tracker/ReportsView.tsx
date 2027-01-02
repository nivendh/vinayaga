import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AttendanceStatus,
  ExportRecord,
  MonthlySummaryResponse,
  ProcurementRecord,
  VehicleLogRecord,
  WeeklySummaryResponse,
  WeeklyWorkerSummary,
} from '../types';
import { SalarySlipModal } from './SalarySlipModal';
import { MonthlyMatrixView } from './MonthlyMatrixView';

interface ReportsViewProps {
  today: string;
  weekDate: string;
  weekly: WeeklySummaryResponse | null;
  loadingWeekly: boolean;
  month: string;
  summary: MonthlySummaryResponse | null;
  loadingMonthly: boolean;
  procurements: ProcurementRecord[];
  vehicleLogs: VehicleLogRecord[];
  exportsList: ExportRecord[];
  onWeekChange: (dateInsideWeek: string) => void;
  onMonthChange: (month: string) => void;
  onMarkSalaryPaid: (
    worker: WeeklyWorkerSummary,
    weekStart: string,
    weekEnd: string,
    amountPaid: number,
    payDate: string
  ) => Promise<void>;
  onDownloadExcel: () => void;
}

const DAY_PILL: Record<AttendanceStatus, { short: string; cls: string }> = {
  Present: { short: 'P', cls: 'bg-palm-100 text-palm-800' },
  Absent: { short: 'A', cls: 'bg-rose-100 text-rose-800' },
  Late: { short: 'L', cls: 'bg-amber-100 text-amber-800' },
  'Half Day': { short: 'HD', cls: 'bg-sky-100 text-sky-800' },
  Leave: { short: 'LV', cls: 'bg-violet-100 text-violet-800' },
};

function shiftDate(iso: string, deltaDays: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function ReportsView({
  today,
  weekDate,
  weekly,
  loadingWeekly,
  month,
  summary,
  loadingMonthly,
  procurements,
  vehicleLogs,
  exportsList,
  onWeekChange,
  onMonthChange,
  onMarkSalaryPaid,
  onDownloadExcel,
}: ReportsViewProps) {
  const [mode, setMode] = useState<'weekly' | 'monthly' | 'matrix' | 'pnl'>('weekly');
  const [slipWorkers, setSlipWorkers] = useState<WeeklyWorkerSummary[] | null>(null);
  const [payModalWorker, setPayModalWorker] = useState<WeeklyWorkerSummary | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payExtraInput, setPayExtraInput] = useState('');
  const [payDateInput, setPayDateInput] = useState(today);
  const [payingWorkerId, setPayingWorkerId] = useState<string | null>(null);
  const [pnlScope, setPnlScope] = useState<'month' | 'all'>('month');

  const openPayModal = (w: WeeklyWorkerSummary) => {
    setPayModalWorker(w);
    setPayAmountInput(String(Math.max(0, w.netPay)));
    setPayExtraInput('');
    setPayDateInput(today);
  };

  const handleConfirmPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weekly || !payModalWorker) return;
    const salaryAmt = Math.max(0, Number(payAmountInput) || 0);
    const extraAmt = Math.max(0, Number(payExtraInput) || 0);
    const totalAmt = Math.round((salaryAmt + extraAmt) * 100) / 100;
    if (!totalAmt || totalAmt <= 0) return;
    setPayingWorkerId(payModalWorker.workerId);
    try {
      await onMarkSalaryPaid(
        payModalWorker,
        weekly.weekStart,
        weekly.weekEnd,
        totalAmt,
        payDateInput || today
      );
      setPayModalWorker(null);
    } finally {
      setPayingWorkerId(null);
    }
  };

  const pnl = useMemo(() => {
    const match = (d: string) => pnlScope === 'all' || String(d || '').startsWith(month);
    const exportIncome = exportsList
      .filter((e) => match(e.date))
      .reduce((s, e) => s + (Number(e.totalAmount) || 0), 0);
    const exportReceived = exportsList
      .filter((e) => match(e.date))
      .reduce((s, e) => s + (Number(e.paidAmount) || 0), 0);
    const huskExpense = procurements
      .filter((p) => match(p.date))
      .reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
    const dieselExpense = vehicleLogs
      .filter((v) => v.category === 'diesel' && match(v.date))
      .reduce((s, v) => s + (Number(v.totalAmount) || 0), 0);
    const serviceExpense = vehicleLogs
      .filter((v) => v.category === 'service' && match(v.date))
      .reduce((s, v) => s + (Number(v.totalAmount) || 0), 0);
    const salaryExpense = pnlScope === 'month' ? Number(summary?.totals.estimatedPay || 0) : Number(summary?.totals.estimatedPay || 0);
    const totalExpense = huskExpense + dieselExpense + serviceExpense + salaryExpense;
    const netProfit = exportIncome - totalExpense;
    return {
      exportIncome,
      exportReceived,
      huskExpense,
      dieselExpense,
      serviceExpense,
      salaryExpense,
      totalExpense,
      netProfit,
    };
  }, [exportsList, procurements, vehicleLogs, summary, month, pnlScope]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-coir-950">
            {mode === 'weekly'
              ? 'Weekly Salary Record'
              : mode === 'monthly'
              ? 'Monthly Record'
              : mode === 'matrix'
              ? 'Monthly Attendance Sheet'
              : 'Profit & Loss Summary'}
          </h1>
          <p className="mt-1 text-sm text-coir-600">
            Vinayaga Coir Products · Owner: G Senthilkumar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-coir-300 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setMode('weekly')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                mode === 'weekly'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setMode('monthly')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                mode === 'monthly'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setMode('matrix')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                mode === 'matrix'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Sheet
            </button>
            <button
              type="button"
              onClick={() => setMode('pnl')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                mode === 'pnl'
                  ? 'bg-coir-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Profit &amp; Loss
            </button>
          </div>

          <button
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-2 rounded-xl bg-palm-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palm-800"
          >
            <Download className="h-4 w-4" />
            Excel
          </button>
        </div>
      </div>

      {/* WEEKLY SALARY VIEW */}
      {mode === 'weekly' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-coir-300 bg-white">
                <button
                  onClick={() => onWeekChange(shiftDate(weekDate, -7))}
                  className="p-2 text-coir-700 hover:bg-cream-50 hover:text-coir-950"
                  title="Previous week"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <input
                  type="date"
                  value={weekDate}
                  onChange={(e) => e.target.value && onWeekChange(e.target.value)}
                  className="border-x border-coir-200 bg-transparent px-3 py-1.5 text-sm font-medium text-coir-900 focus:outline-none"
                />
                <button
                  onClick={() => onWeekChange(shiftDate(weekDate, 7))}
                  className="p-2 text-coir-700 hover:bg-cream-50 hover:text-coir-950"
                  title="Next week"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                onClick={() => onWeekChange(today)}
                className="rounded-lg border border-coir-300 bg-white px-3 py-2 text-xs font-semibold text-coir-800 hover:bg-cream-50"
              >
                This Week
              </button>
            </div>

            {weekly && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-coir-800">
                  Week: <span className="text-palm-800">{weekly.weekStart}</span>{' '}
                  to <span className="text-palm-800">{weekly.weekEnd}</span>
                </span>
                {weekly.workers.length > 0 && (
                  <button
                    onClick={() => setSlipWorkers(weekly.workers)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-coir-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-coir-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print All Slips
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Weekly KPI Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-coir-600">
                Gross Weekly Pay
              </p>
              <p className="mt-2 text-2xl font-bold text-coir-950">
                ₹{(weekly?.totals.weeklyPay ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Advance Deducted
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-700">
                -₹{(weekly?.totals.advance ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-palm-200 bg-palm-50/70 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-palm-800">
                Net Salary to Pay
              </p>
              <p className="mt-2 text-2xl font-bold text-palm-900">
                ₹{(weekly?.totals.netPay ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-coir-600">
                Days Recorded / Hours
              </p>
              <p className="mt-2 text-2xl font-bold text-coir-950">
                {weekly?.daysRecorded ?? 0}/7
                <span className="ml-2 text-sm font-medium text-coir-600">
                  {weekly?.totals.totalHours.toFixed(1) ?? '0.0'}h
                </span>
              </p>
            </div>
          </div>

          {/* Weekly Cards (Mobile) & Table (Desktop) */}
          <div className="overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-coir-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-palm-700" />
                <h2 className="text-sm font-semibold text-coir-950">
                  Weekly Attendance &amp; Net Payout
                </h2>
              </div>
              <span className="text-xs text-coir-600">
                Net = Gross − Advance
              </span>
            </div>

            {/* Mobile Weekly Payout Cards */}
            <div className="divide-y divide-coir-100 md:hidden">
              {loadingWeekly ? (
                <div className="px-4 py-10 text-center text-sm text-coir-600">
                  Calculating weekly salary...
                </div>
              ) : !weekly || weekly.workers.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-coir-600">
                  No workers found for this week.
                </div>
              ) : (
                weekly.workers.map((w) => (
                  <div key={w.workerId} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-coir-950">
                          {w.name}
                        </div>
                        <div className="text-xs text-coir-600">
                          {w.workerId} · ₹{w.dailyWage}/day · {w.shift}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] font-medium uppercase text-coir-400">
                          Net Payable
                        </div>
                        <div className="text-lg font-bold text-palm-800">
                          ₹{w.netPay.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-7 gap-1">
                      {w.days.map((d) => {
                        const pill = d.status ? DAY_PILL[d.status] : null;
                        return (
                          <div key={d.date} className="text-center">
                            <div className="mb-1 text-[10px] font-medium text-coir-400">
                              {d.label.slice(0, 2)}
                            </div>
                            {pill ? (
                              <span
                                className={`inline-flex w-full justify-center rounded py-1 text-[11px] font-bold ${pill.cls}`}
                              >
                                {pill.short}
                              </span>
                            ) : (
                              <span className="inline-flex w-full justify-center rounded bg-cream-50 py-1 text-[11px] text-slate-300">
                                -
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="text-coir-700">
                        Gross:{' '}
                        <strong>₹{w.weeklyPay.toLocaleString('en-IN')}</strong>
                      </span>
                      <span className="font-semibold text-amber-700">
                        Advance:{' '}
                        {w.advance > 0
                          ? `-₹${w.advance.toLocaleString('en-IN')}`
                          : '₹0'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {w.netPay > 0 ? (
                          <button
                            type="button"
                            disabled={payingWorkerId === w.workerId}
                            onClick={() => openPayModal(w)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {payingWorkerId === w.workerId ? '...' : 'Pay'}
                          </button>
                        ) : w.weeklyPay > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Paid
                            </span>
                            <button
                              type="button"
                              onClick={() => openPayModal(w)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                            >
                              + Extra
                            </button>
                          </>
                        ) : null}
                        <button
                          onClick={() => setSlipWorkers([w])}
                          className="inline-flex items-center gap-1 rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-bold text-palm-800"
                        >
                          <Printer className="h-3 w-3" />
                          Slip
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-coir-200 text-sm">
                <thead className="bg-cream-50 text-left text-xs font-semibold uppercase tracking-wide text-coir-600">
                  <tr>
                    <th className="px-4 py-3">Worker</th>
                    {(weekly?.days || []).map((d) => (
                      <th key={d.date} className="px-2 py-3 text-center">
                        <div>{d.label}</div>
                        <div className="font-normal text-[10px] text-coir-400">
                          {d.date.slice(5)}
                        </div>
                      </th>
                    ))}
                    <th className="px-3 py-3 text-right">Gross</th>
                    <th className="px-3 py-3 text-right text-amber-700">
                      Advance
                    </th>
                    <th className="px-4 py-3 text-right text-palm-800">
                      Net Payable
                    </th>
                    <th className="px-3 py-3 text-right">Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-coir-100">
                  {loadingWeekly ? (
                    <tr>
                      <td
                        colSpan={12}
                        className="px-4 py-12 text-center text-coir-600"
                      >
                        Calculating weekly salary...
                      </td>
                    </tr>
                  ) : !weekly || weekly.workers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={12}
                        className="px-4 py-12 text-center text-coir-600"
                      >
                        No workers found for this week.
                      </td>
                    </tr>
                  ) : (
                    weekly.workers.map((w) => (
                      <tr key={w.workerId} className="hover:bg-cream-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-coir-950">
                            {w.name}
                          </div>
                          <div className="text-xs text-coir-600">
                            {w.workerId} · ₹{w.dailyWage}/day · {w.shift}
                          </div>
                        </td>
                        {w.days.map((d) => {
                          const pill = d.status ? DAY_PILL[d.status] : null;
                          return (
                            <td key={d.date} className="px-2 py-3 text-center">
                              {pill ? (
                                <span
                                  title={`${d.date}: ${d.status}`}
                                  className={`inline-flex min-w-[28px] justify-center rounded px-1.5 py-0.5 text-xs font-bold ${pill.cls}`}
                                >
                                  {pill.short}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-300">—</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="px-3 py-3 text-right text-coir-800">
                          ₹{w.weeklyPay.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-amber-700">
                          {w.advance > 0
                            ? `-₹${w.advance.toLocaleString('en-IN')}`
                            : '₹0'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-palm-800">
                          ₹{w.netPay.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {w.netPay > 0 ? (
                              <button
                                type="button"
                                disabled={payingWorkerId === w.workerId}
                                onClick={() => openPayModal(w)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
                                title="Pay weekly salary (auto-adds to Daily Expenses & extra goes to Advance)"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {payingWorkerId === w.workerId ? '...' : 'Pay'}
                              </button>
                            ) : w.weeklyPay > 0 ? (
                              <>
                                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Paid
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openPayModal(w)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                                  title="Pay extra amount (goes to next week's Advance & Daily Expenses)"
                                >
                                  + Extra
                                </button>
                              </>
                            ) : null}
                            <button
                              onClick={() => setSlipWorkers([w])}
                              className="inline-flex items-center gap-1 rounded-lg bg-palm-50 px-2.5 py-1 text-xs font-bold text-palm-800 hover:bg-palm-100"
                              title="Print salary slip"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Slip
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
        </>
      )}

      {/* MONTHLY RECORD VIEW */}
      {mode === 'monthly' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && onMonthChange(e.target.value)}
              className="rounded-lg border border-coir-300 bg-white px-3 py-2 text-sm font-medium text-coir-900 focus:border-palm-600 focus:outline-none"
            />
            <span className="text-sm font-medium text-coir-700">
              Showing full monthly summary for{' '}
              <strong className="text-coir-950">{month}</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-coir-600">
                Gross Monthly Salary
              </p>
              <p className="mt-2 text-2xl font-bold text-coir-950">
                ₹{(summary?.totals.estimatedPay ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Total Advances
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-700">
                -₹{(summary?.totals.advance ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-palm-200 bg-palm-50/70 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-palm-800">
                Net Monthly Payable
              </p>
              <p className="mt-2 text-2xl font-bold text-palm-900">
                ₹{(summary?.totals.netPay ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-coir-600">
                Days Recorded
              </p>
              <p className="mt-2 text-2xl font-bold text-coir-950">
                {summary?.daysRecorded ?? 0}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-coir-200 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-palm-700" />
                <h2 className="text-sm font-semibold text-coir-950">
                  Worker Summary — {month}
                </h2>
              </div>
              <span className="text-xs text-coir-600">
                Net = Gross − Advances
              </span>
            </div>

            {/* Mobile Monthly Cards */}
            <div className="divide-y divide-coir-100 md:hidden">
              {loadingMonthly ? (
                <div className="px-4 py-10 text-center text-sm text-coir-600">
                  Calculating monthly summary...
                </div>
              ) : !summary || summary.workers.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-coir-600">
                  No records for {month} yet.
                </div>
              ) : (
                summary.workers.map((w) => (
                  <div key={w.workerId} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-coir-950">
                          {w.name}
                        </div>
                        <div className="text-xs text-coir-600">
                          {w.workerId} · ₹{w.dailyWage}/day · {w.totalHours.toFixed(1)}h
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] font-medium uppercase text-coir-400">
                          Net Payable
                        </div>
                        <div className="text-lg font-bold text-palm-800">
                          ₹{w.netPay.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-5 gap-1.5 text-center text-xs">
                      <div className="rounded-lg bg-palm-50 py-1.5 font-semibold text-palm-700">
                        <div className="text-[10px] opacity-75">P</div>
                        {w.present}
                      </div>
                      <div className="rounded-lg bg-amber-50 py-1.5 font-semibold text-amber-700">
                        <div className="text-[10px] opacity-75">L</div>
                        {w.late}
                      </div>
                      <div className="rounded-lg bg-sky-50 py-1.5 font-semibold text-sky-700">
                        <div className="text-[10px] opacity-75">HD</div>
                        {w.halfDay}
                      </div>
                      <div className="rounded-lg bg-violet-50 py-1.5 font-semibold text-violet-700">
                        <div className="text-[10px] opacity-75">LV</div>
                        {w.leave}
                      </div>
                      <div className="rounded-lg bg-rose-50 py-1.5 font-semibold text-rose-700">
                        <div className="text-[10px] opacity-75">A</div>
                        {w.absent}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="text-coir-700">
                        Gross:{' '}
                        <strong>₹{w.estimatedPay.toLocaleString('en-IN')}</strong>
                      </span>
                      <span className="font-semibold text-amber-700">
                        Advance:{' '}
                        {w.advance > 0
                          ? `-₹${w.advance.toLocaleString('en-IN')}`
                          : '₹0'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-coir-200 text-sm">
                <thead className="bg-cream-50 text-left text-xs font-semibold uppercase tracking-wide text-coir-600">
                  <tr>
                    <th className="px-4 py-3">Worker</th>
                    <th className="px-3 py-3 text-center text-palm-700">P</th>
                    <th className="px-3 py-3 text-center text-amber-700">L</th>
                    <th className="px-3 py-3 text-center text-sky-700">HD</th>
                    <th className="px-3 py-3 text-center text-violet-700">LV</th>
                    <th className="px-3 py-3 text-center text-rose-700">A</th>
                    <th className="px-3 py-3 text-right">Hours</th>
                    <th className="px-3 py-3 text-right">Gross</th>
                    <th className="px-3 py-3 text-right text-amber-700">
                      Advance
                    </th>
                    <th className="px-4 py-3 text-right text-palm-800">
                      Net Payable
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-coir-100">
                  {loadingMonthly ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-12 text-center text-coir-600"
                      >
                        Calculating monthly summary...
                      </td>
                    </tr>
                  ) : !summary || summary.workers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-12 text-center text-coir-600"
                      >
                        No records for {month} yet.
                      </td>
                    </tr>
                  ) : (
                    summary.workers.map((w) => (
                      <tr key={w.workerId} className="hover:bg-cream-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-coir-950">
                            {w.name}
                          </div>
                          <div className="text-xs text-coir-600">
                            {w.workerId} · ₹{w.dailyWage}/day · {w.shift}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-palm-700">
                          {w.present}
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-amber-600">
                          {w.late}
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-sky-700">
                          {w.halfDay}
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-violet-700">
                          {w.leave}
                        </td>
                        <td className="px-3 py-3 text-center font-semibold text-rose-600">
                          {w.absent}
                        </td>
                        <td className="px-3 py-3 text-right text-coir-800">
                          {w.totalHours.toFixed(1)}h
                        </td>
                        <td className="px-3 py-3 text-right text-coir-800">
                          ₹{w.estimatedPay.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-amber-700">
                          {w.advance > 0
                            ? `-₹${w.advance.toLocaleString('en-IN')}`
                            : '₹0'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-palm-800">
                          ₹{w.netPay.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* PROFIT & LOSS SUMMARY */}
      {mode === 'pnl' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-coir-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-coir-200 bg-cream-50 p-1">
                <button
                  onClick={() => setPnlScope('month')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    pnlScope === 'month' ? 'bg-palm-700 text-white' : 'text-coir-700'
                  }`}
                >
                  This Month
                </button>
                <button
                  onClick={() => setPnlScope('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    pnlScope === 'all' ? 'bg-palm-700 text-white' : 'text-coir-700'
                  }`}
                >
                  All Time (Exports/Expenses)
                </button>
              </div>
              {pnlScope === 'month' && (
                <input
                  type="month"
                  value={month}
                  onChange={(e) => e.target.value && onMonthChange(e.target.value)}
                  className="rounded-xl border border-coir-200 bg-white px-3 py-1.5 text-sm font-medium text-coir-900"
                />
              )}
            </div>
            <span className="text-xs font-medium text-coir-600">
              Net = Exports Income − (Salaries + Husk + Diesel + Service)
            </span>
          </div>

          {/* Big P&L Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-palm-200 bg-palm-50 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-palm-800">
                Total Income (Exports)
              </p>
              <p className="mt-2 text-3xl font-extrabold text-palm-900">
                ₹{pnl.exportIncome.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-palm-700">
                Received: ₹{pnl.exportReceived.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                Total Expenses
              </p>
              <p className="mt-2 text-3xl font-extrabold text-amber-800">
                ₹{pnl.totalExpense.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-amber-700">
                Salary + Husk + Diesel + Services
              </p>
            </div>

            <div
              className={`rounded-2xl border p-5 shadow-sm ${
                pnl.netProfit >= 0
                  ? 'border-palm-300 bg-white'
                  : 'border-rose-300 bg-rose-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p
                  className={`text-xs font-bold uppercase tracking-wide ${
                    pnl.netProfit >= 0 ? 'text-palm-800' : 'text-rose-800'
                  }`}
                >
                  {pnl.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
                </p>
                {pnl.netProfit >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-palm-700" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-rose-700" />
                )}
              </div>
              <p
                className={`mt-2 text-3xl font-extrabold ${
                  pnl.netProfit >= 0 ? 'text-palm-800' : 'text-rose-700'
                }`}
              >
                {pnl.netProfit >= 0 ? '' : '-'}₹
                {Math.abs(pnl.netProfit).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Breakdown Card */}
          <div className="rounded-2xl border border-coir-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-coir-950">
              Expense Breakdown ({pnlScope === 'month' ? month : 'All Time'})
            </h2>
            <div className="mt-4 space-y-3.5 text-sm">
              {[
                { label: 'Worker Salaries (Gross)', value: pnl.salaryExpense, color: 'bg-palm-700' },
                { label: 'மட்ட கொழுமுதல் (Husk Purchase)', value: pnl.huskExpense, color: 'bg-coir-700' },
                { label: 'வண்டி டீசல் (Vehicle Diesel)', value: pnl.dieselExpense, color: 'bg-amber-600' },
                { label: 'வண்டி சர்வீசஸ் (Vehicle Service)', value: pnl.serviceExpense, color: 'bg-teal-700' },
              ].map((row) => {
                const pct =
                  pnl.totalExpense > 0
                    ? Math.round((row.value / pnl.totalExpense) * 100)
                    : 0;
                return (
                  <div key={row.label}>
                    <div className="flex justify-between font-medium text-coir-900">
                      <span>{row.label}</span>
                      <span>
                        <strong>₹{row.value.toLocaleString('en-IN')}</strong>{' '}
                        <span className="text-xs text-coir-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-cream-200">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* MONTHLY ATTENDANCE SHEET (NAMES IN COLUMN, DATES IN ROW) */}
      {mode === 'matrix' && (
        <MonthlyMatrixView month={month} onMonthChange={onMonthChange} />
      )}

      {/* Pay Weekly Salary Modal */}
      {payModalWorker && weekly && (() => {
        const salaryAmt = Math.max(0, Number(payAmountInput) || 0);
        const extraInputAmt = Math.max(0, Number(payExtraInput) || 0);
        const entered = Math.round((salaryAmt + extraInputAmt) * 100) / 100;
        const payable = Math.max(0, payModalWorker.netPay);
        const extra = Math.max(0, Math.round((entered - payable) * 100) / 100);
        const remaining = Math.max(0, Math.round((payable - entered) * 100) / 100);
        const nextSunday = shiftDate(weekly.weekEnd, 1);
        return (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            onClick={() => setPayModalWorker(null)}
          >
            <form
              onSubmit={handleConfirmPay}
              onClick={(e) => e.stopPropagation()}
              className="pb-safe w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
            >
              <h3 className="text-lg font-extrabold text-slate-900">
                {payable > 0 ? 'Pay Salary' : 'Add Extra Advance'} — {payModalWorker.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Week: {weekly.weekStart} to {weekly.weekEnd} · Auto-adds to Daily Expenses
              </p>

              <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Pay</span>
                  <span className="font-semibold">₹{payModalWorker.weeklyPay.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-1 flex justify-between text-amber-700">
                  <span>Already Paid / Advance</span>
                  <span className="font-semibold">-₹{payModalWorker.advance.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-emerald-800">
                  <span>Balance Payable</span>
                  <span>₹{payable.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-slate-700">
                    Salary Amount (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={payAmountInput}
                    onChange={(e) => setPayAmountInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-amber-700">
                    Extra / Advance (₹)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={payExtraInput}
                    onChange={(e) => setPayExtraInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-amber-300 bg-amber-50/50 px-3 py-2.5 text-sm font-bold text-amber-900 focus:border-amber-600 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="mt-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-slate-700">
                    Payment Date
                  </span>
                  <input
                    type="date"
                    required
                    value={payDateInput}
                    onChange={(e) => setPayDateInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </label>
              </div>

              {entered > 0 && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                  <div className="font-bold">
                    Total Paying Today: ₹{entered.toLocaleString('en-IN')} (added to Daily Expenses)
                  </div>
                  <div className="mt-1">
                    {extra > 0 ? (
                      <>
                        This week balance becomes <strong>₹0</strong>. Extra{' '}
                        <strong>₹{extra.toLocaleString('en-IN')}</strong> goes to{' '}
                        <strong>Advance</strong> for next week ({nextSunday}).
                      </>
                    ) : remaining > 0 ? (
                      <>
                        Partial payment. Remaining balance:{' '}
                        <strong>₹{remaining.toLocaleString('en-IN')}</strong>.
                      </>
                    ) : (
                      <>
                        Full payment. This week balance becomes <strong>₹0 (Paid)</strong>.
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayModalWorker(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={entered <= 0 || payingWorkerId === payModalWorker.workerId}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {payingWorkerId === payModalWorker.workerId ? 'Saving...' : 'Confirm Pay'}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Printable Salary Slip Modal */}
      {slipWorkers && weekly && (
        <SalarySlipModal
          weekStart={weekly.weekStart}
          weekEnd={weekly.weekEnd}
          workers={slipWorkers}
          onClose={() => setSlipWorkers(null)}
        />
      )}
    </div>
  );
}
