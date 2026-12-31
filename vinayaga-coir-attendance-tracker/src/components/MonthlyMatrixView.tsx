import { useEffect, useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { api } from '../api/client';
import { AttendanceStatus, MonthlyMatrixResponse } from '../types';

interface MonthlyMatrixViewProps {
  month: string;
  onMonthChange: (month: string) => void;
}

const CELL_STYLE: Record<AttendanceStatus, { short: string; cls: string }> = {
  Present: { short: 'P', cls: 'bg-emerald-100 text-emerald-800' },
  Absent: { short: 'A', cls: 'bg-rose-100 text-rose-800' },
  Late: { short: 'L', cls: 'bg-amber-100 text-amber-800' },
  'Half Day': { short: 'HD', cls: 'bg-sky-100 text-sky-800' },
  Leave: { short: 'LV', cls: 'bg-violet-100 text-violet-800' },
};

export function MonthlyMatrixView({
  month,
  onMonthChange,
}: MonthlyMatrixViewProps) {
  const [data, setData] = useState<MonthlyMatrixResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getMonthlyMatrix(month)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load register');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month]);

  const filteredRows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.rows;
    return data.rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.workerId.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [data, search]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await api.downloadMonthlyMatrixExcel(month);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search worker..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-slate-600" />
            Print
          </button>
          <button
            type="button"
            disabled={exporting || !data || data.rows.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Download Sheet (.xlsx)'}
          </button>
        </div>
      </div>

      {/* Printable Register */}
      <div
        id="print-area"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Vinayaga Coir Products — Monthly Attendance Register ({month})
            </h2>
            <p className="text-xs text-slate-500">
              Worker Name in Column · Dates across Row · Scroll sideways on mobile
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">P Present</span>
            <span className="rounded bg-rose-100 px-2 py-0.5 text-rose-800">A Absent</span>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">L Late</span>
            <span className="rounded bg-sky-100 px-2 py-0.5 text-sky-800">HD Half</span>
            <span className="rounded bg-violet-100 px-2 py-0.5 text-violet-800">LV Leave</span>
          </div>
        </div>

        {error && (
          <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-xs">
            <thead>
              <tr className="bg-emerald-900 text-white">
                <th className="sticky left-0 z-20 min-w-[160px] border-b border-r border-emerald-800 bg-emerald-900 px-3 py-2.5 text-left text-xs font-extrabold">
                  Worker Name
                </th>
                {data?.days.map((d) => (
                  <th
                    key={d.date}
                    className={`min-w-[30px] border-b border-r border-emerald-800/70 px-1 py-1.5 text-center font-bold ${
                      d.isSunday ? 'bg-rose-900/70 text-rose-100' : ''
                    }`}
                  >
                    <div className="leading-none">{d.day}</div>
                    <div className="mt-0.5 text-[9px] font-semibold opacity-80">
                      {d.weekday}
                    </div>
                  </th>
                ))}
                <th className="border-b border-r border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-bold">
                  P
                </th>
                <th className="border-b border-r border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-bold">
                  A
                </th>
                <th className="border-b border-r border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-bold">
                  L
                </th>
                <th className="border-b border-r border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-bold">
                  HD
                </th>
                <th className="border-b border-r border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-bold">
                  LV
                </th>
                <th className="min-w-[54px] border-b border-emerald-800 bg-emerald-950 px-2 py-2 text-center font-extrabold">
                  Days
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td
                    colSpan={(data?.days.length || 31) + 7}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Loading monthly attendance register...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={(data?.days.length || 31) + 7}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No workers found for {month}.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.workerId} className="hover:bg-slate-50/80">
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2 text-left">
                      <div className="truncate font-bold text-slate-900">
                        {row.name}
                      </div>
                      <div className="text-[10px] font-medium text-slate-400">
                        {row.workerId}
                        {row.role ? ` · ${row.role}` : ''}
                      </div>
                    </td>
                    {data?.days.map((d) => {
                      const st = row.byDate[d.date];
                      const style = st ? CELL_STYLE[st] : null;
                      return (
                        <td
                          key={d.date}
                          title={`${row.name} · ${d.date}: ${st || 'Unmarked'}`}
                          className={`border-r border-slate-100 px-0.5 py-2 text-center font-bold ${
                            d.isSunday && !style ? 'bg-rose-50/50' : ''
                          }`}
                        >
                          {style ? (
                            <span
                              className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded px-0.5 text-[10px] font-extrabold ${style.cls}`}
                            >
                              {style.short}
                            </span>
                          ) : (
                            <span className="text-slate-200">·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border-r border-slate-100 bg-emerald-50/50 px-2 py-2 text-center font-bold tabular-nums text-emerald-800">
                      {row.present}
                    </td>
                    <td className="border-r border-slate-100 bg-rose-50/40 px-2 py-2 text-center font-bold tabular-nums text-rose-700">
                      {row.absent}
                    </td>
                    <td className="border-r border-slate-100 bg-amber-50/40 px-2 py-2 text-center font-bold tabular-nums text-amber-800">
                      {row.late}
                    </td>
                    <td className="border-r border-slate-100 bg-sky-50/40 px-2 py-2 text-center font-bold tabular-nums text-sky-800">
                      {row.halfDay}
                    </td>
                    <td className="border-r border-slate-100 bg-violet-50/40 px-2 py-2 text-center font-bold tabular-nums text-violet-800">
                      {row.leave}
                    </td>
                    <td className="bg-slate-50 px-2 py-2 text-center font-extrabold tabular-nums text-slate-900">
                      {row.totalDays}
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
