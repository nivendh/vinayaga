import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AttendanceStatus,
  MonthlySummaryResponse,
  WeeklySummaryResponse,
} from '../types';

interface ReportsViewProps {
  today: string;
  weekDate: string;
  weekly: WeeklySummaryResponse | null;
  loadingWeekly: boolean;
  month: string;
  summary: MonthlySummaryResponse | null;
  loadingMonthly: boolean;
  onWeekChange: (dateInsideWeek: string) => void;
  onMonthChange: (month: string) => void;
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
  onWeekChange,
  onMonthChange,
  onDownloadExcel,
}: ReportsViewProps) {
  const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-coir-950">
            {mode === 'weekly' ? 'Weekly Salary Record' : 'Monthly Record'}
          </h1>
          <p className="mt-1 text-sm text-coir-600">
            Vinayaga Coir Products · Owner: G Senthilkumar · Advances auto-deducted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Weekly / Monthly Switcher */}
          <div className="inline-flex rounded-lg border border-coir-300 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setMode('weekly')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition ${
                mode === 'weekly'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Weekly Salary
            </button>
            <button
              type="button"
              onClick={() => setMode('monthly')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition ${
                mode === 'monthly'
                  ? 'bg-palm-700 text-white shadow-sm'
                  : 'text-coir-700 hover:text-coir-950'
              }`}
            >
              Monthly Record
            </button>
          </div>

          <button
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-2 rounded-lg bg-palm-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palm-700"
          >
            <Download className="h-4 w-4" />
            Download Excel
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
              <span className="text-sm font-semibold text-coir-800">
                Week: <span className="text-palm-800">{weekly.weekStart}</span>{' '}
                to <span className="text-palm-800">{weekly.weekEnd}</span>
              </span>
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-coir-100">
                  {loadingWeekly ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-12 text-center text-coir-600"
                      >
                        Calculating weekly salary...
                      </td>
                    </tr>
                  ) : !weekly || weekly.workers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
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
    </div>
  );
}
