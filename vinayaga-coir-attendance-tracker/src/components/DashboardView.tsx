import {
  ArrowRight,
  BarChart3,
  Boxes,
  CalendarCheck,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Fuel,
  MessageCircle,
  Package,
  Receipt,
  Truck,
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
  onGoToProcurements: () => void;
  onGoToVehicles: () => void;
  onGoToExports: () => void;
  onGoToExpenses: () => void;
  onGoToStocks: () => void;
  onGoToBilling: () => void;
  onGoToReports: () => void;
  onDownloadExcel: () => void;
  onOpenOwnerReport: () => void;
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

const AVATAR_TONES = [
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-800',
  'bg-indigo-100 text-indigo-800',
  'bg-teal-100 text-teal-800',
  'bg-rose-100 text-rose-800',
];

export function DashboardView({
  today,
  entries,
  totalWorkers,
  health,
  onGoToAttendance,
  onGoToWorkers,
  onGoToAdvances,
  onGoToProcurements,
  onGoToVehicles,
  onGoToExports,
  onGoToExpenses,
  onGoToStocks,
  onGoToBilling,
  onGoToReports,
  onDownloadExcel,
  onOpenOwnerReport,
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

  const quickActions = [
    {
      label: 'Mark Attendance',
      ta: 'வருகை பதிவு',
      icon: CalendarCheck,
      iconBg: 'from-emerald-500 to-emerald-700',
      onClick: onGoToAttendance,
    },
    {
      label: 'Workers',
      ta: 'தொழிலாளர்கள்',
      icon: Users,
      iconBg: 'from-slate-600 to-slate-800',
      onClick: onGoToWorkers,
    },
    {
      label: 'Advances',
      ta: 'முன்பணம்',
      icon: Wallet,
      iconBg: 'from-amber-500 to-orange-600',
      onClick: onGoToAdvances,
    },
    {
      label: 'Husk Purchase',
      ta: 'மட்ட கொழுமுதல்',
      icon: Package,
      iconBg: 'from-lime-600 to-emerald-700',
      onClick: onGoToProcurements,
    },
    {
      label: 'Vehicle Logs',
      ta: 'வண்டி டீசல்/சர்வீஸ்',
      icon: Fuel,
      iconBg: 'from-sky-500 to-blue-700',
      onClick: onGoToVehicles,
    },
    {
      label: 'Exports',
      ta: 'Peat · Panji · Coir',
      icon: Truck,
      iconBg: 'from-teal-500 to-cyan-700',
      onClick: onGoToExports,
    },
    {
      label: 'Daily Expenses',
      ta: 'தினசரி செலவுகள்',
      icon: Receipt,
      iconBg: 'from-rose-500 to-pink-700',
      onClick: onGoToExpenses,
    },
    {
      label: 'Daily Stock',
      ta: 'Peat Cake · Coir',
      icon: Boxes,
      iconBg: 'from-emerald-600 to-green-800',
      onClick: onGoToStocks,
    },
    {
      label: 'GST Billing',
      ta: 'வரி பில் / PDF',
      icon: FileText,
      iconBg: 'from-indigo-500 to-violet-700',
      onClick: onGoToBilling,
    },
    {
      label: 'Salary & P/L',
      ta: 'சம்பளம் / லாபம்',
      icon: BarChart3,
      iconBg: 'from-emerald-600 to-teal-800',
      onClick: onGoToReports,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Emerald Hero Banner */}
      <div className="brand-hero relative overflow-hidden rounded-3xl p-5 text-white shadow-xl shadow-emerald-950/15 sm:p-7">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="hidden rounded-2xl bg-white/95 p-1.5 shadow-lg ring-2 ring-emerald-300/40 sm:block">
              <img
                src="/logo.png"
                alt="Vinayaga Coir Products logo"
                className="h-14 w-14 rounded-xl object-contain"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100 backdrop-blur-sm">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      health?.dbConnected
                        ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]'
                        : 'bg-amber-300'
                    }`}
                  />
                  {health?.dbConnected ? 'Cloud DB Live' : 'Local Mode'}
                </span>
                <span className="text-[11px] font-semibold text-emerald-200/90">
                  {today}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Vinayaga Coir Products
              </h1>
              <p className="mt-1 text-xs font-medium text-emerald-100/90 sm:text-sm">
                Owner: <strong className="text-white">G Senthilkumar</strong> · Daily
                Operations &amp; Payroll Hub
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-2.5">
            <button
              onClick={onOpenOwnerReport}
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-400/20 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-emerald-400/30 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4 text-emerald-200" />
              Send Report
            </button>
            <button
              onClick={onDownloadExcel}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[0.98]"
            >
              <Download className="h-4 w-4 text-emerald-200" />
              Excel
            </button>
            <button
              onClick={onGoToAttendance}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-900 shadow-lg transition hover:bg-emerald-50 active:scale-[0.98]"
            >
              <CalendarCheck className="h-4 w-4 text-emerald-700" />
              Attendance
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Integrated Today Progress Bar */}
        <div className="relative z-10 mt-5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-100">Today&apos;s Attendance Progress</span>
            <span className="tabular-nums text-white">
              {marked}/{entries.length} marked · {attendancePct}% present
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-lime-300 transition-all duration-500"
              style={{ width: `${marked > 0 ? attendancePct : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Upgraded Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="exec-card exec-card-hover relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-slate-700" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Active Staff
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold tabular-nums text-slate-900">
            {entries.length}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {totalWorkers} total workers
          </p>
        </div>

        <div className="exec-card exec-card-hover relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              Present
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold tabular-nums text-emerald-700">
            {present + late}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700/80">
            {marked > 0 ? `${attendancePct}% attendance` : 'Not marked yet'}
          </p>
        </div>

        <div className="exec-card exec-card-hover relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-rose-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-rose-600">
              Absent
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <UserX className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold tabular-nums text-rose-600">
            {absent}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {halfOrLeave} half / leave
          </p>
        </div>

        <div className="exec-card exec-card-hover relative overflow-hidden p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-amber-600">
              Late
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold tabular-nums text-amber-600">
            {late}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {entries.length - marked} pending mark
          </p>
        </div>
      </div>

      {/* Vibrant Quick-Action Grid */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">
            Quick Actions · விரைவு தேர்வு
          </h2>
          <span className="text-[11px] font-semibold text-emerald-700">
            One-tap shortcuts
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                onClick={action.onClick}
                className="exec-card exec-card-hover group flex items-center justify-between gap-2.5 p-3.5 text-left active:scale-[0.98] sm:flex-col sm:items-start sm:gap-3 sm:p-4"
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md transition-transform duration-200 group-hover:scale-105 ${action.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <ChevronRight className="hidden h-4 w-4 text-slate-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-emerald-600 sm:block" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {action.label}
                  </p>
                  <p className="truncate text-[11px] font-medium text-slate-500">
                    {action.ta}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Today's Roster with Initial Avatars */}
      <div className="exec-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Today&apos;s Worker Status
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Live daily roster · {entries.length} active staff
            </p>
          </div>
          <button
            onClick={onGoToAttendance}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            Edit all
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Mobile List */}
        <div className="divide-y divide-slate-100 md:hidden">
          {entries.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              No active workers yet. Add workers to start marking attendance.
            </div>
          ) : (
            entries.map((entry, idx) => (
              <div
                key={entry.workerId}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      AVATAR_TONES[idx % AVATAR_TONES.length]
                    }`}
                  >
                    {getInitials(entry.workerName)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-bold text-slate-900">
                      {entry.workerName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {entry.workerId} · {entry.shift || 'General'}
                      {entry.hours ? ` · ${entry.hours.toFixed(1)}h` : ''}
                    </div>
                  </div>
                </div>
                <StatusBadge status={entry.status} />
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-white text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Worker</th>
                <th className="px-5 py-3">Shift</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Check In</th>
                <th className="px-5 py-3">Check Out</th>
                <th className="px-5 py-3">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    No active workers yet. Add workers to start marking attendance.
                  </td>
                </tr>
              ) : (
                entries.map((entry, idx) => (
                  <tr
                    key={entry.workerId}
                    className="transition hover:bg-emerald-50/40"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(entry.workerName)}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">
                            {entry.workerName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {entry.workerId} · {entry.role || 'Staff'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {entry.shift || 'General'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-600">
                      {entry.checkIn || '—'}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-slate-600">
                      {entry.checkOut || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-bold tabular-nums text-slate-900">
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
