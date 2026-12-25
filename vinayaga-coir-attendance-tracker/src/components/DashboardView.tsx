import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Download,
  FileSpreadsheet,
  UserCheck,
  UserX,
  Users,
  Wallet,
} from 'lucide-react';
import { AttendanceEntry, HealthInfo } from '../types';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  today: string;
  entries: AttendanceEntry[];
  totalWorkers: number;
  health: HealthInfo | null;
  onGoToAttendance: () => void;
  onGoToWorkers: () => void;
  onGoToAdvances: () => void;
  onDownloadExcel: () => void;
}

function formatBytes(bytes: number) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DashboardView({
  today,
  entries,
  totalWorkers,
  health,
  onGoToAttendance,
  onGoToWorkers,
  onGoToAdvances,
  onDownloadExcel,
}: DashboardViewProps) {
  const present = entries.filter((e) => e.status === 'Present').length;
  const late = entries.filter((e) => e.status === 'Late').length;
  const absent = entries.filter((e) => e.status === 'Absent').length;
  const halfOrLeave = entries.filter(
    (e) => e.status === 'Half Day' || e.status === 'Leave'
  ).length;
  const marked = entries.filter((e) => e.status !== '').length;
  const attendancePct =
    marked > 0 ? Math.round(((present + late) / marked) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Branded Hero Card */}
      <div className="brand-hero relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-palm-950/15 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-coir-300/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-14 left-1/3 h-40 w-40 rounded-full bg-palm-300/15 blur-2xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="shrink-0 rounded-full bg-cream-50 p-1 shadow-md ring-2 ring-coir-300/50">
              <img
                src="/logo.png"
                alt="Vinayaga Coir Products logo"
                className="h-16 w-16 rounded-full object-contain sm:h-20 sm:w-20"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-palm-200">
                Fibers · Ropes · Peat Blocks
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Vinayaga Coir Products
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-cream-50 backdrop-blur-sm">
                  <img
                    src="/owner.jpg"
                    alt="G Senthilkumar"
                    className="h-5 w-5 rounded-full object-cover object-top ring-1 ring-coir-300/70"
                  />
                  G Senthilkumar
                </span>
                <span className="rounded-full bg-black/20 px-2.5 py-0.5 font-medium text-cream-100">
                  {today}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
            <button
              onClick={onGoToAttendance}
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-cream-50 px-4 py-2.5 text-sm font-bold text-palm-900 shadow-sm transition hover:bg-white active:scale-[0.98]"
            >
              <CalendarCheck className="h-4 w-4 text-palm-700" />
              Mark Attendance
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onGoToAdvances}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[0.98]"
            >
              <Wallet className="h-4 w-4 text-coir-200" />
              Advance
            </button>
            <button
              onClick={onDownloadExcel}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[0.98]"
            >
              <Download className="h-4 w-4 text-palm-200" />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Bold KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-coir-200/80 bg-cream-50 p-4 shadow-sm lg:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-coir-700 sm:text-sm">
              Active Staff
            </span>
            <span className="rounded-xl bg-coir-100 p-2 text-coir-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-coir-950">
            {entries.length}
          </p>
          <p className="mt-1 text-[11px] font-medium text-coir-600 sm:text-xs">
            {totalWorkers} total workers
          </p>
        </div>

        <div className="rounded-2xl border border-palm-200 bg-palm-50/80 p-4 shadow-sm lg:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-palm-800 sm:text-sm">
              Present
            </span>
            <span className="rounded-xl bg-palm-100 p-2 text-palm-700">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-palm-800">
            {present + late}
          </p>
          <p className="mt-1 text-[11px] font-medium text-palm-700 sm:text-xs">
            {marked > 0 ? `${attendancePct}% attendance` : 'Not marked yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 shadow-sm lg:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800 sm:text-sm">
              Absent
            </span>
            <span className="rounded-xl bg-rose-100 p-2 text-rose-700">
              <UserX className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-rose-700">
            {absent}
          </p>
          <p className="mt-1 text-[11px] font-medium text-rose-600 sm:text-xs">
            {halfOrLeave} half / leave
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 shadow-sm lg:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800 sm:text-sm">
              Late
            </span>
            <span className="rounded-xl bg-amber-100 p-2 text-amber-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-amber-700">
            {late}
          </p>
          <p className="mt-1 text-[11px] font-medium text-amber-700 sm:text-xs">
            {entries.length - marked} pending mark
          </p>
        </div>
      </div>

      {/* Sync / Storage Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-palm-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-palm-100 p-2.5 text-palm-700">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-coir-950">
              Auto-Saved in Browser &amp; Google Sheets Ready
            </p>
            <p className="mt-0.5 text-xs text-coir-600">
              {health
                ? `${formatBytes(health.fileSizeBytes)} saved locally · Export full 5-sheet Excel anytime`
                : 'Ready — all data is saved safely in this browser'}
            </p>
          </div>
        </div>
        <button
          onClick={onGoToWorkers}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-coir-200 bg-cream-100 px-3.5 py-2 text-xs font-bold text-coir-800 transition hover:bg-coir-100"
        >
          Manage Workers
        </button>
      </div>

      {/* Today's Roster */}
      <div className="overflow-hidden rounded-2xl border border-coir-200/80 bg-cream-50 shadow-sm">
        <div className="flex items-center justify-between border-b border-coir-200/70 bg-white px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 className="text-base font-bold text-coir-950">
            Today&apos;s Worker Status
          </h2>
          <button
            onClick={onGoToAttendance}
            className="text-xs font-bold uppercase tracking-wide text-palm-700 hover:text-palm-900"
          >
            Edit all →
          </button>
        </div>

        {/* Mobile List */}
        <div className="divide-y divide-coir-100 md:hidden">
          {entries.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-coir-600">
              No active workers yet. Add workers to start marking attendance.
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.workerId}
                className="flex items-center justify-between gap-3 bg-cream-50 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-coir-950">
                    {entry.workerName}
                  </div>
                  <div className="text-xs text-coir-600">
                    {entry.workerId} · {entry.shift || 'General'}
                    {entry.hours ? ` · ${entry.hours.toFixed(1)}h` : ''}
                  </div>
                </div>
                <StatusBadge status={entry.status} />
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-coir-100 text-sm">
            <thead className="bg-cream-100/80 text-left text-xs font-semibold uppercase tracking-wide text-coir-700">
              <tr>
                <th className="px-5 py-3">Worker</th>
                <th className="px-5 py-3">Shift</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Check In</th>
                <th className="px-5 py-3">Check Out</th>
                <th className="px-5 py-3">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100 bg-white">
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-coir-600"
                  >
                    No active workers yet. Add workers to start marking attendance.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.workerId} className="hover:bg-cream-50">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-coir-950">
                        {entry.workerName}
                      </div>
                      <div className="text-xs text-coir-600">
                        {entry.workerId} · {entry.role || 'Staff'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg bg-coir-100 px-2.5 py-0.5 text-xs font-semibold text-coir-800">
                        {entry.shift || 'General'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="px-5 py-3.5 text-coir-700">
                      {entry.checkIn || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-coir-700">
                      {entry.checkOut || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-coir-900">
                      {entry.hours ? `${entry.hours.toFixed(1)}h` : '—'}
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
