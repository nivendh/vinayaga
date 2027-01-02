import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import {
  AdvanceRecord,
  AttendanceEntry,
  DailyExpenseRecord,
  StockItem,
  StockLogRecord,
  VehicleLogRecord,
  WeeklySummaryResponse,
} from '../types';

interface OwnerReportModalProps {
  open: boolean;
  today: string;
  entries: AttendanceEntry[];
  expenses: DailyExpenseRecord[];
  advances: AdvanceRecord[];
  vehicleLogs: VehicleLogRecord[];
  stocks: StockLogRecord[];
  weeklySummary: WeeklySummaryResponse | null;
  onClose: () => void;
  onDownloadExcel: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const OWNER_PHONE_KEY = 'vcp_owner_whatsapp_v1';
const DEFAULT_OWNER_PHONE = '9443408684';

const STOCK_LABELS: Record<StockItem, { label: string; defaultUnit: string }> = {
  peat_cake: { label: 'Coco Peat Cake', defaultUnit: 'Blocks' },
  coir: { label: 'Coir', defaultUnit: 'Kg' },
  coir_bundle: { label: 'Coir Bundle', defaultUnit: 'Bundles' },
};

function sanitizeWhatsAppPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  // Automatically add India country code (91) for 10-digit mobile numbers
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function OwnerReportModal({
  open,
  today,
  entries,
  expenses,
  advances,
  vehicleLogs,
  stocks,
  weeklySummary,
  onClose,
  onDownloadExcel,
  onNotify,
}: OwnerReportModalProps) {
  const [ownerPhone, setOwnerPhone] = useState(() => {
    try {
      return localStorage.getItem(OWNER_PHONE_KEY) || DEFAULT_OWNER_PHONE;
    } catch {
      return DEFAULT_OWNER_PHONE;
    }
  });
  const [managerNote, setManagerNote] = useState('');
  const [copied, setCopied] = useState(false);

  const reportText = useMemo(() => {
    const presentList = entries.filter((e) => e.status === 'Present');
    const lateList = entries.filter((e) => e.status === 'Late');
    const halfDayList = entries.filter((e) => e.status === 'Half Day');
    const leaveList = entries.filter((e) => e.status === 'Leave');
    const absentList = entries.filter((e) => e.status === 'Absent');
    const marked = entries.filter((e) => e.status !== '').length;
    const formatNames = (list: AttendanceEntry[]) =>
      list.length > 0 ? ` (${list.map((w) => w.workerName).join(', ')})` : '';

    const todayExpenses = expenses.filter((e) => e.date === today);
    const expenseTotal = todayExpenses.reduce((s, e) => s + e.amount, 0);

    const todayVehicle = vehicleLogs.filter((v) => v.date === today);
    const vehicleTotal = todayVehicle.reduce((s, v) => s + v.totalAmount, 0);

    const isSalarySettlement = (note?: string) =>
      String(note || '').trim().startsWith('[Weekly Salary Paid');
    const todayAdvRows = advances.filter((a) => a.date === today);
    const todaySalaryPaid = todayAdvRows.filter((a) => isSalarySettlement(a.notes));
    const todayRealAdvances = todayAdvRows.filter((a) => !isSalarySettlement(a.notes));
    const salaryPaidTotal = todaySalaryPaid.reduce((s, a) => s + a.amount, 0);
    const advanceTotal = todayRealAdvances.reduce((s, a) => s + a.amount, 0);

    const stockLines = (['peat_cake', 'coir', 'coir_bundle'] as StockItem[]).map(
      (itemKey) => {
        const meta = STOCK_LABELS[itemKey];
        const rows = stocks.filter((s) => s.item === itemKey);
        const byUnit = new Map<string, number>();
        for (const r of rows) {
          const u = r.unit || meta.defaultUnit;
          const delta = r.movement === 'in' ? r.quantity : -r.quantity;
          byUnit.set(u, (byUnit.get(u) || 0) + delta);
        }
        if (byUnit.size === 0) {
          return `• ${meta.label}: 0 ${meta.defaultUnit}`;
        }
        const parts = Array.from(byUnit.entries()).map(
          ([u, bal]) => `${(Math.round(bal * 100) / 100).toLocaleString('en-IN')} ${u}`
        );
        return `• ${meta.label}: ${parts.join(' | ')}`;
      }
    );

    const lines: string[] = [
      `*VINAYAGA COIR PRODUCTS*`,
      `Daily Manager Report · ${today}`,
      `To: G Senthilkumar (Owner)`,
      ``,
      `*1. ATTENDANCE (வருகை)*`,
      `• Marked: ${marked}/${entries.length}`,
      `• Present: ${presentList.length}${formatNames(presentList)}`,
      `• Absent: ${absentList.length}${formatNames(absentList)}`,
      ...(lateList.length > 0
        ? [`• Late: ${lateList.length}${formatNames(lateList)}`]
        : []),
      ...(halfDayList.length > 0
        ? [`• Half Day: ${halfDayList.length}${formatNames(halfDayList)}`]
        : []),
      ...(leaveList.length > 0
        ? [`• Leave: ${leaveList.length}${formatNames(leaveList)}`]
        : []),
      ``,
      `*2. TODAY'S EXPENSES (செலவுகள்)*`,
    ];

    if (todayExpenses.length === 0) {
      lines.push(`• None recorded today (₹0)`);
    } else {
      todayExpenses.forEach((e) => {
        const statusTag = e.paymentStatus === 'Pending' ? 'NOT PAID' : 'PAID';
        const detail = [e.description, e.paidTo].filter(Boolean).join(' · ');
        lines.push(
          `• ${e.category}${detail ? ` (${detail})` : ''}: ₹${e.amount.toLocaleString('en-IN')} [${statusTag}]`
        );
      });
      lines.push(`• *Total Expenses: ₹${expenseTotal.toLocaleString('en-IN')}*`);
    }

    lines.push(``, `*3. DIESEL & VEHICLE (வண்டி செலவு)*`);
    if (todayVehicle.length === 0) {
      lines.push(`• None recorded today (₹0)`);
    } else {
      todayVehicle.forEach((v) => {
        const typeLabel =
          v.category === 'diesel'
            ? 'Diesel'
            : `Service${v.serviceType ? ` - ${v.serviceType}` : ''}`;
        const extra = [
          v.category === 'diesel' && v.liters > 0 ? `${v.liters}L` : '',
          v.workshopOrBunk,
        ]
          .filter(Boolean)
          .join(' · ');
        const statusTag =
          v.balanceAmount > 0
            ? `NOT PAID (Bal ₹${v.balanceAmount.toLocaleString('en-IN')})`
            : 'PAID';
        lines.push(
          `• ${v.vehicleNo} — ${typeLabel}${extra ? ` (${extra})` : ''}: ₹${v.totalAmount.toLocaleString('en-IN')} [${statusTag}]`
        );
      });
      lines.push(`• *Total Vehicle: ₹${vehicleTotal.toLocaleString('en-IN')}*`);
    }

    if (todayExpenses.length > 0 && todayVehicle.length > 0) {
      lines.push(
        ``,
        `• *Combined Total Today: ₹${(expenseTotal + vehicleTotal).toLocaleString('en-IN')}*`
      );
    }

    lines.push(``, `*4. SALARY & ADVANCES (சம்பளம்)*`);
    if (todaySalaryPaid.length > 0) {
      lines.push(
        `• Salary Paid Today: ₹${salaryPaidTotal.toLocaleString('en-IN')} (${todaySalaryPaid
          .map((a) => `${a.workerName} ₹${a.amount}`)
          .join(', ')})`
      );
    }
    if (todayRealAdvances.length > 0) {
      lines.push(
        `• Advances Given Today: ₹${advanceTotal.toLocaleString('en-IN')} (${todayRealAdvances
          .map((a) => `${a.workerName} ₹${a.amount}`)
          .join(', ')})`
      );
    } else if (todaySalaryPaid.length === 0) {
      lines.push(`• Salary / Advances Today: ₹0`);
    }
    if (weeklySummary) {
      lines.push(
        `• This Week (${weeklySummary.weekStart} to ${weeklySummary.weekEnd}):`
      );
      lines.push(
        `  - Weekly Pay: ₹${weeklySummary.totals.weeklyPay.toLocaleString('en-IN')}`
      );
      if (weeklySummary.totals.advance > 0) {
        const weekAdvWorkers = weeklySummary.workers
          .filter((w) => w.advance > 0)
          .map((w) => `${w.name} ₹${w.advance.toLocaleString('en-IN')}`);
        lines.push(
          `  - Earlier Advance (Deducted): -₹${weeklySummary.totals.advance.toLocaleString('en-IN')}${
            weekAdvWorkers.length > 0 ? ` (${weekAdvWorkers.join(', ')})` : ''
          }`
        );
      }
      lines.push(
        `  - Net Balance Payable: ₹${weeklySummary.totals.netPay.toLocaleString('en-IN')}`
      );
    }

    const pendingExpenses = expenses.filter((e) => e.paymentStatus === 'Pending');
    const pendingVehicle = vehicleLogs.filter((v) => v.balanceAmount > 0);
    const pendingExpTotal = pendingExpenses.reduce((s, e) => s + e.amount, 0);
    const pendingVehTotal = pendingVehicle.reduce((s, v) => s + v.balanceAmount, 0);
    const grandPending = pendingExpTotal + pendingVehTotal;

    lines.push(``, `*5. AVAILABLE STOCKS (இருப்பு ஸ்டாக்)*`, ...stockLines);

    lines.push(``, `*6. NOT PAID LIST (கொடுக்க வேண்டியது)*`);
    if (grandPending === 0) {
      lines.push(`• All bills paid (₹0 pending)`);
    } else {
      pendingExpenses.forEach((p) => {
        lines.push(
          `• ${p.category}${p.description ? ` (${p.description})` : ''}: ₹${p.amount.toLocaleString('en-IN')}${p.paidTo ? ` — ${p.paidTo}` : ''} [${p.date}] [NOT PAID]`
        );
      });
      pendingVehicle.forEach((v) => {
        lines.push(
          `• Vehicle ${v.vehicleNo} (${v.category === 'diesel' ? 'Diesel' : 'Service'}): ₹${v.balanceAmount.toLocaleString('en-IN')} balance [${v.date}] [NOT PAID]`
        );
      });
      lines.push(`• *Total Not Paid: ₹${grandPending.toLocaleString('en-IN')}*`);
    }

    if (managerNote.trim()) {
      lines.push(``, `*NOTE:* ${managerNote.trim()}`);
    }

    lines.push(``, `Sent via Vinayaga Coir App`);
    return lines.join('\n');
  }, [entries, expenses, vehicleLogs, advances, stocks, weeklySummary, today, managerNote]);

  if (!open) return null;

  const handlePhoneChange = (val: string) => {
    setOwnerPhone(val);
    try {
      localStorage.setItem(OWNER_PHONE_KEY, val);
    } catch {
      // ignore
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      onNotify('success', 'Daily report copied! Paste in WhatsApp or SMS.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Could not copy automatically. Select text manually.');
    }
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = sanitizeWhatsAppPhone(ownerPhone);
    const encoded = encodeURIComponent(reportText);
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="pb-safe flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-slide-up sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-800 to-teal-700 px-5 py-4 text-white">
          <div>
            <h2 className="text-base font-extrabold">
              Send Daily Report to Owner
            </h2>
            <p className="text-xs text-emerald-100">
              உரிமையாளருக்கு அறிக்கை · G Senthilkumar ({today})
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-white/15 p-2 text-white transition hover:bg-white/25"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-600">
                <Phone className="h-3.5 w-3.5 text-emerald-700" />
                Owner WhatsApp No. (saved)
              </span>
              <input
                type="tel"
                value={ownerPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-600">
                Extra Note (optional)
              </span>
              <input
                type="text"
                value={managerNote}
                onChange={(e) => setManagerNote(e.target.value)}
                placeholder="e.g. Load dispatched..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Preview Message (Auto-generated)
            </p>
            <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-800">
              {reportText}
            </pre>
          </div>

          <p className="text-[11px] text-slate-500">
            Leave WhatsApp number blank to pick the owner manually in WhatsApp.
            A 10-digit Indian number automatically uses <strong>+91</strong>.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="grid grid-cols-1 gap-2 border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
          <button
            onClick={handleSendWhatsApp}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] sm:col-span-2"
          >
            <MessageCircle className="h-4 w-4" />
            Send on WhatsApp
          </button>
          <button
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy
              </>
            )}
          </button>
          <button
            onClick={onDownloadExcel}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:col-span-3"
          >
            <Download className="h-3.5 w-3.5" />
            Also Download Full Excel Spreadsheet (.xlsx)
          </button>
        </div>
      </div>
    </div>
  );
}
