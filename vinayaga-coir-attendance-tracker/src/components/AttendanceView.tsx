import { useMemo, useState } from 'react';
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Save,
  Search,
} from 'lucide-react';
import { AttendanceEntry, AttendanceStatus } from '../types';
import { STATUS_OPTIONS } from './StatusBadge';

interface AttendanceViewProps {
  date: string;
  entries: AttendanceEntry[];
  loading: boolean;
  saving: boolean;
  dirty: boolean;
  onDateChange: (date: string) => void;
  onUpdateEntry: (workerId: string, patch: Partial<AttendanceEntry>) => void;
  onMarkAllPresent: () => void;
  onSave: () => void;
  today: string;
}

const SHIFT_OPTIONS = ['Morning', 'General', 'Evening', 'Night'];

function shiftDate(iso: string, deltaDays: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function calcPreviewHours(checkIn: string, checkOut: string, status: string) {
  if (status === 'Absent' || status === 'Leave' || !status) return null;
  if (!checkIn || !checkOut) {
    if (status === 'Half Day') return { hours: 4, ot: 0 };
    return { hours: 8, ot: 0 };
  }
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const diff = outH * 60 + outM - (inH * 60 + inM);
  if (Number.isNaN(diff) || diff <= 0) return null;
  const hours = Math.round((diff / 60) * 10) / 10;
  const ot = Math.max(0, Math.round((hours - 8) * 10) / 10);
  return { hours, ot };
}

export function AttendanceView({
  date,
  entries,
  loading,
  saving,
  dirty,
  onDateChange,
  onUpdateEntry,
  onMarkAllPresent,
  onSave,
  today,
}: AttendanceViewProps) {
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('All');

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const matchesShift =
        shiftFilter === 'All' || (e.shift || 'General') === shiftFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        e.workerName.toLowerCase().includes(q) ||
        e.workerId.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q);
      return matchesShift && matchesQuery;
    });
  }, [entries, search, shiftFilter]);

  const markedCount = entries.filter((e) => e.status !== '').length;

  const handleStatusClick = (entry: AttendanceEntry, status: AttendanceStatus) => {
    const patch: Partial<AttendanceEntry> = { status };
    if (status === 'Absent' || status === 'Leave') {
      patch.checkIn = '';
      patch.checkOut = '';
    } else if (!entry.checkIn && !entry.checkOut) {
      patch.checkIn = status === 'Late' ? '09:30' : '09:00';
      patch.checkOut = status === 'Half Day' ? '13:00' : '17:00';
    }
    onUpdateEntry(entry.workerId, patch);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-coir-950">
            Mark Daily Attendance
          </h1>
          <p className="mt-1 text-sm text-coir-600">
            Saved automatically in browser storage ({markedCount}/
            {entries.length} marked)
          </p>
        </div>

        {/* Date Picker Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-coir-300 bg-white shadow-sm">
            <button
              onClick={() => onDateChange(shiftDate(date, -1))}
              className="p-2 text-coir-700 hover:bg-cream-50 hover:text-coir-950"
              title="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
              className="border-x border-coir-200 bg-transparent px-3 py-1.5 text-sm font-medium text-coir-900 focus:outline-none"
            />
            <button
              onClick={() => onDateChange(shiftDate(date, 1))}
              className="p-2 text-coir-700 hover:bg-cream-50 hover:text-coir-950"
              title="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {date !== today && (
            <button
              onClick={() => onDateChange(today)}
              className="rounded-lg border border-coir-300 bg-white px-3 py-2 text-sm font-medium text-coir-800 hover:bg-cream-50"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-coir-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-coir-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search worker name or ID..."
              className="w-full rounded-lg border border-coir-300 py-2 pl-9 pr-3 text-sm focus:border-palm-600 focus:outline-none focus:ring-2 focus:ring-palm-600/20"
            />
          </div>
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="rounded-lg border border-coir-300 bg-white px-3 py-2 text-sm text-coir-800 focus:border-palm-600 focus:outline-none"
          >
            <option value="All">All Shifts</option>
            {SHIFT_OPTIONS.map((sh) => (
              <option key={sh} value={sh}>
                {sh} Shift
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
          <button
            onClick={onMarkAllPresent}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-palm-300 bg-palm-50 px-3.5 py-2.5 text-sm font-medium text-palm-800 transition hover:bg-palm-100 sm:py-2"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Present
          </button>
          <button
            onClick={onSave}
            disabled={saving || markedCount === 0}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition sm:py-2 ${
              dirty
                ? 'bg-palm-700 hover:bg-palm-800'
                : 'bg-coir-800 hover:bg-coir-900'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Save className="h-4 w-4" />
            {saving
              ? 'Saving...'
              : dirty
              ? 'Save Attendance *'
              : 'Save Attendance'}
          </button>
        </div>
      </div>

      {/* Mobile Touch-Friendly Attendance Cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-12 text-center text-sm text-coir-600 shadow-sm">
            Loading attendance sheet...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-coir-200 bg-white px-4 py-12 text-center text-sm text-coir-600 shadow-sm">
            No matching active workers found.
          </div>
        ) : (
          filtered.map((entry) => {
            const timesDisabled =
              entry.status === 'Absent' ||
              entry.status === 'Leave' ||
              entry.status === '';
            const preview = calcPreviewHours(
              entry.checkIn,
              entry.checkOut,
              entry.status
            );
            return (
              <div
                key={entry.workerId}
                className="rounded-2xl border border-coir-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-coir-950">
                      {entry.workerName}
                    </div>
                    <div className="text-xs text-coir-600">
                      {entry.workerId} · {entry.role || 'Staff'}
                    </div>
                  </div>
                  <select
                    value={entry.shift || 'General'}
                    onChange={(e) =>
                      onUpdateEntry(entry.workerId, { shift: e.target.value })
                    }
                    className="rounded-lg border border-coir-200 bg-cream-50 px-2.5 py-1 text-xs font-medium text-coir-800 focus:border-palm-600 focus:outline-none"
                  >
                    {SHIFT_OPTIONS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Big Tap Status Buttons */}
                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = entry.status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleStatusClick(entry, opt.value)}
                        className={`flex flex-col items-center justify-center rounded-lg border py-2.5 text-xs font-bold transition active:scale-95 ${
                          active
                            ? opt.activeClass
                            : 'border-coir-200 bg-cream-50 text-coir-800 hover:bg-coir-100'
                        }`}
                      >
                        <span>{opt.short}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Check In / Out + Hours */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-coir-600">
                      Check In
                    </span>
                    <input
                      type="time"
                      disabled={timesDisabled}
                      value={entry.checkIn}
                      onChange={(e) =>
                        onUpdateEntry(entry.workerId, { checkIn: e.target.value })
                      }
                      className="w-full rounded-lg border border-coir-300 px-2.5 py-1.5 text-sm text-coir-900 disabled:bg-coir-100 disabled:text-coir-400"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-coir-600">
                      Check Out
                    </span>
                    <input
                      type="time"
                      disabled={timesDisabled}
                      value={entry.checkOut}
                      onChange={(e) =>
                        onUpdateEntry(entry.workerId, { checkOut: e.target.value })
                      }
                      className="w-full rounded-lg border border-coir-300 px-2.5 py-1.5 text-sm text-coir-900 disabled:bg-coir-100 disabled:text-coir-400"
                    />
                  </label>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={entry.notes}
                    placeholder="Optional note..."
                    onChange={(e) =>
                      onUpdateEntry(entry.workerId, { notes: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-coir-200 px-3 py-1.5 text-sm text-coir-800 focus:border-palm-600 focus:outline-none"
                  />
                  {preview && (
                    <span className="shrink-0 rounded-lg bg-coir-100 px-2.5 py-1.5 text-xs font-semibold text-coir-800">
                      {preview.hours}h
                      {preview.ot > 0 && (
                        <span className="ml-1 text-amber-700">+{preview.ot}</span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {filtered.length > 0 && (
          <div className="rounded-2xl border border-coir-200 bg-cream-50 px-3.5 py-2.5 text-center text-[11px] text-coir-600">
            <strong>P</strong> Present · <strong>A</strong> Absent ·{' '}
            <strong>L</strong> Late · <strong>HD</strong> Half Day ·{' '}
            <strong>LV</strong> Leave
          </div>
        )}
      </div>

      {/* Desktop Attendance Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-coir-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-coir-200 text-sm">
            <thead className="bg-cream-50 text-left text-xs font-semibold uppercase tracking-wide text-coir-600">
              <tr>
                <th className="px-4 py-3">Worker</th>
                <th className="px-3 py-3">Shift</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Check In</th>
                <th className="px-3 py-3">Check Out</th>
                <th className="px-3 py-3">Hours / OT</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coir-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-coir-600">
                    Loading attendance sheet...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-coir-600">
                    No matching active workers found.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const timesDisabled =
                    entry.status === 'Absent' ||
                    entry.status === 'Leave' ||
                    entry.status === '';
                  const preview = calcPreviewHours(
                    entry.checkIn,
                    entry.checkOut,
                    entry.status
                  );

                  return (
                    <tr key={entry.workerId} className="hover:bg-cream-50/60">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-coir-950">
                          {entry.workerName}
                        </div>
                        <div className="text-xs text-coir-600">
                          {entry.workerId} · {entry.role || 'Staff'}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <select
                          value={entry.shift || 'General'}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, { shift: e.target.value })
                          }
                          className="rounded-md border border-coir-200 bg-white px-2 py-1 text-xs text-coir-800 focus:border-palm-600 focus:outline-none"
                        >
                          {SHIFT_OPTIONS.map((sh) => (
                            <option key={sh} value={sh}>
                              {sh}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <div className="flex flex-wrap gap-1">
                          {STATUS_OPTIONS.map((opt) => {
                            const active = entry.status === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                title={opt.label}
                                onClick={() => handleStatusClick(entry, opt.value)}
                                className={`min-w-[34px] rounded-md border px-2 py-1 text-xs font-semibold transition ${
                                  active
                                    ? opt.activeClass
                                    : 'border-coir-200 bg-white text-coir-700 hover:border-coir-300 hover:bg-cream-50'
                                }`}
                              >
                                {opt.short}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <input
                          type="time"
                          disabled={timesDisabled}
                          value={entry.checkIn}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              checkIn: e.target.value,
                            })
                          }
                          className="rounded-md border border-coir-300 px-2 py-1 text-xs text-coir-900 disabled:bg-coir-100 disabled:text-coir-400"
                        />
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <input
                          type="time"
                          disabled={timesDisabled}
                          value={entry.checkOut}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              checkOut: e.target.value,
                            })
                          }
                          className="rounded-md border border-coir-300 px-2 py-1 text-xs text-coir-900 disabled:bg-coir-100 disabled:text-coir-400"
                        />
                      </td>

                      <td className="px-3 py-3.5 align-middle text-xs font-medium text-coir-800">
                        {preview ? (
                          <div>
                            <span>{preview.hours}h</span>
                            {preview.ot > 0 && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                +{preview.ot}h OT
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-coir-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <input
                          type="text"
                          value={entry.notes}
                          placeholder="Optional note..."
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              notes: e.target.value,
                            })
                          }
                          className="w-full min-w-[130px] rounded-md border border-coir-200 px-2.5 py-1 text-xs text-coir-800 focus:border-palm-600 focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-coir-200 bg-cream-50 px-4 py-2.5 text-xs text-coir-600">
          <span>
            Key: <strong>P</strong> Present · <strong>A</strong> Absent ·{' '}
            <strong>L</strong> Late · <strong>HD</strong> Half Day ·{' '}
            <strong>LV</strong> Leave
          </span>
          <span>Overtime is auto-calculated after 8 hours/day.</span>
        </div>
      </div>
    </div>
  );
}
