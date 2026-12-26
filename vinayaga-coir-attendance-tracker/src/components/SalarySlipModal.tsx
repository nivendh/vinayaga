import { Printer, X } from 'lucide-react';
import { WeeklyWorkerSummary } from '../types';

interface SalarySlipModalProps {
  weekStart: string;
  weekEnd: string;
  workers: WeeklyWorkerSummary[];
  onClose: () => void;
}

const SHORT_LABEL: Record<string, string> = {
  Present: 'P',
  Absent: 'A',
  Late: 'L',
  'Half Day': 'HD',
  Leave: 'LV',
};

export function SalarySlipModal({
  weekStart,
  weekEnd,
  workers,
  onClose,
}: SalarySlipModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-coir-950/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-cream-50 shadow-2xl">
        {/* Toolbar (hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-coir-200 bg-white px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-coir-950">
              Printable Weekly Salary Slip{workers.length > 1 ? `s (${workers.length})` : ''}
            </h2>
            <p className="text-xs text-coir-600">
              {weekStart} to {weekEnd} · Use &ldquo;Save as PDF&rdquo; in print dialog
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-palm-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palm-800"
            >
              <Printer className="h-4 w-4" />
              Print / PDF
            </button>
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-coir-500 hover:bg-coir-100 hover:text-coir-900"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Slips */}
        <div id="print-area" className="overflow-y-auto p-4 sm:p-6">
          <div className="space-y-6">
            {workers.map((w, idx) => (
              <div
                key={w.workerId}
                className={`rounded-2xl border border-coir-300 bg-white p-6 text-coir-950 ${
                  idx < workers.length - 1 ? 'page-break' : ''
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b-2 border-palm-800 pb-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src="/logo.png"
                      alt="Vinayaga Coir Products"
                      className="h-14 w-14 rounded-full border border-coir-200 object-contain"
                    />
                    <div>
                      <h3 className="text-xl font-extrabold tracking-tight text-palm-900">
                        Vinayaga Coir Products
                      </h3>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-coir-700">
                        Fibers · Ropes · Peat Blocks
                      </p>
                      <p className="mt-0.5 text-xs text-coir-600">
                        Owner: <strong>G Senthilkumar</strong>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-lg bg-palm-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-palm-900">
                      Weekly Salary Slip
                    </span>
                    <p className="mt-1.5 text-xs font-medium text-coir-700">
                      {weekStart} to {weekEnd}
                    </p>
                  </div>
                </div>

                {/* Worker Info */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-cream-50 p-3.5 text-sm sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-coir-600">Worker Name</div>
                    <div className="font-bold text-coir-950">{w.name}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-coir-600">Worker ID</div>
                    <div className="font-mono font-semibold text-coir-900">{w.workerId}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-coir-600">Shift / Role</div>
                    <div className="font-semibold text-coir-900">
                      {w.shift} {w.role ? `· ${w.role}` : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-coir-600">Daily Wage</div>
                    <div className="font-bold text-palm-800">
                      ₹{Number(w.dailyWage || 0).toLocaleString('en-IN')}/day
                    </div>
                  </div>
                </div>

                {/* 7-day Attendance Strip */}
                <div className="mt-4">
                  <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-coir-700">
                    Attendance (Mon – Sun)
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                    {w.days.map((d) => (
                      <div
                        key={d.date}
                        className="rounded-lg border border-coir-200 bg-cream-50 px-1 py-2"
                      >
                        <div className="text-[10px] font-semibold text-coir-600">
                          {d.label}
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold text-coir-950">
                          {d.status ? SHORT_LABEL[d.status] || d.status : '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Earnings & Deduction Table */}
                <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl border border-coir-200 p-3.5">
                    <div className="mb-2 border-b border-coir-100 pb-1 text-xs font-bold uppercase text-palm-800">
                      Summary
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-coir-700">Present Days</span>
                      <span className="font-semibold">{w.present + w.late}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-coir-700">Half Days</span>
                      <span className="font-semibold">{w.halfDay}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-coir-700">Absent / Leave</span>
                      <span className="font-semibold">{w.absent} / {w.leave}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-coir-700">Total Hours / OT</span>
                      <span className="font-semibold">
                        {w.totalHours.toFixed(1)}h (+{w.overtime.toFixed(1)}h)
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-coir-200 p-3.5">
                    <div className="mb-2 border-b border-coir-100 pb-1 text-xs font-bold uppercase text-palm-800">
                      Salary Calculation
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-coir-700">Gross Weekly Pay</span>
                      <span className="font-semibold">
                        ₹{w.weeklyPay.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 text-amber-800">
                      <span>Advance Deducted</span>
                      <span className="font-semibold">
                        -₹{w.advance.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t-2 border-palm-700 pt-2 text-base font-extrabold text-palm-900">
                      <span>Net Payable</span>
                      <span>₹{w.netPay.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Signatures */}
                <div className="mt-8 grid grid-cols-2 gap-8 pt-4 text-center text-xs text-coir-600">
                  <div>
                    <div className="mx-auto w-40 border-b border-coir-400 pb-6" />
                    <div className="mt-1 font-semibold">Worker Signature</div>
                  </div>
                  <div>
                    <div className="mx-auto w-40 border-b border-coir-400 pb-6" />
                    <div className="mt-1 font-semibold">
                      Authorized Signature (G Senthilkumar)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
