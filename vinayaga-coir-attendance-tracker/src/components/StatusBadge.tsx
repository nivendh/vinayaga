import { AttendanceStatus } from '../types';

export const STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  short: string;
  label: string;
  activeClass: string;
  badgeClass: string;
}> = [
  {
    value: 'Present',
    short: 'P',
    label: 'Present',
    activeClass: 'bg-palm-700 text-white border-palm-700 shadow-sm',
    badgeClass: 'bg-palm-50 text-palm-800 border-palm-200',
  },
  {
    value: 'Absent',
    short: 'A',
    label: 'Absent',
    activeClass: 'bg-rose-700 text-white border-rose-700 shadow-sm',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    value: 'Late',
    short: 'L',
    label: 'Late',
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-sm',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    value: 'Half Day',
    short: 'HD',
    label: 'Half Day',
    activeClass: 'bg-teal-700 text-white border-teal-700 shadow-sm',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    value: 'Leave',
    short: 'LV',
    label: 'Leave',
    activeClass: 'bg-coir-600 text-white border-coir-600 shadow-sm',
    badgeClass: 'bg-coir-100 text-coir-800 border-coir-300',
  },
];

export function StatusBadge({ status }: { status: AttendanceStatus | '' }) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full border border-cream-300 bg-cream-100 px-2.5 py-0.5 text-xs font-medium text-coir-700">
        Unmarked
      </span>
    );
  }
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        opt?.badgeClass || 'bg-cream-100 text-coir-700 border-cream-300'
      }`}
    >
      {status}
    </span>
  );
}
