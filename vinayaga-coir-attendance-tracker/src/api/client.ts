import ExcelJS from 'exceljs';
import {
  AdminInfo,
  AdvanceRecord,
  AppSettings,
  AttendanceEntry,
  AttendanceStatus,
  DailyExpenseRecord,
  ExportRecord,
  ExportType,
  GstInvoice,
  HealthInfo,
  MonthlyMatrixDay,
  MonthlyMatrixResponse,
  MonthlyMatrixRow,
  MonthlySummaryResponse,
  ProcurementRecord,
  StockItem,
  StockLogRecord,
  StockMovement,
  VehicleCategory,
  VehicleLogRecord,
  WeeklySummaryResponse,
  Worker,
} from '../types';

const COMPANY_NAME = 'Vinayaga Coir Products';
const COMPANY_OWNER = 'G Senthilkumar';
const STANDARD_HOURS = 8;

const KEYS = {
  workers: 'vcp_workers_v1',
  attendance: 'vcp_attendance_v1',
  advances: 'vcp_advances_v1',
  procurements: 'vcp_procurements_v1',
  vehicles: 'vcp_vehicles_v1',
  exports: 'vcp_exports_v1',
  invoices: 'vcp_invoices_v1',
  expenses: 'vcp_expenses_v1',
  stocks: 'vcp_stocks_v1',
  settings: 'vcp_settings_v1',
  auth: 'vcp_auth_v1',
  session: 'vcp_session_v1',
  lockout: 'vcp_login_lockout_v1',
};

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
export const SESSION_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

interface StoredSession {
  username: string;
  token?: string;
  loggedInAt: string;
  lastActiveAt: number;
}

interface StoredLockout {
  attempts: number;
  lockedUntil: number;
}

interface StoredAuth {
  username: string;
  passwordHash: string;
  isDefaultPassword: boolean;
  updatedAt: string;
}

interface StoredAttendanceRecord {
  date: string;
  workerId: string;
  workerName: string;
  shift: string;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  hours: number;
  overtime: number;
  notes: string;
  updatedAt: string;
}

let cachedRemoteMode: boolean | null = null;

async function isRemoteDbActive(): Promise<boolean> {
  if (cachedRemoteMode !== null) return cachedRemoteMode;
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      const data = await res.json();
      cachedRemoteMode = Boolean(data?.dbConnected);
      return cachedRemoteMode;
    }
  } catch {
    // offline or Vite dev without /api
  }
  cachedRemoteMode = false;
  return false;
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const sess = readSession();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(sess?.token ? { Authorization: `Bearer ${sess.token}` } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const d = await res.json();
      if (d?.error) msg = d.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json();
}

function readSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

function writeSession(sess: StoredSession) {
  sessionStorage.setItem(KEYS.session, JSON.stringify(sess));
}

function clearSession() {
  sessionStorage.removeItem(KEYS.session);
  localStorage.removeItem(KEYS.session);
}

function getLockoutState(): StoredLockout {
  return readJSON<StoredLockout>(KEYS.lockout, { attempts: 0, lockedUntil: 0 });
}

function setLockoutState(state: StoredLockout) {
  writeJSON(KEYS.lockout, state);
}

function clearLockout() {
  localStorage.removeItem(KEYS.lockout);
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function loadOrInitAuth(): Promise<StoredAuth> {
  const existing = readJSON<StoredAuth | null>(KEYS.auth, null);
  if (existing && existing.passwordHash && existing.username) {
    return existing;
  }
  const rec: StoredAuth = {
    username: 'admin',
    passwordHash: await sha256('admin123'),
    isDefaultPassword: true,
    updatedAt: new Date().toISOString(),
  };
  writeJSON(KEYS.auth, rec);
  return rec;
}

function toAdminInfo(rec: StoredAuth): AdminInfo {
  return {
    username: rec.username,
    isDefaultPassword: rec.isDefaultPassword,
    updatedAt: rec.updatedAt,
  };
}

const VALID_STATUSES: AttendanceStatus[] = [
  'Present',
  'Absent',
  'Late',
  'Half Day',
  'Leave',
];

const STATUS_STYLES: Record<string, { fill: string; font: string }> = {
  Present: { fill: 'FFDCFCE7', font: 'FF166534' },
  Absent: { fill: 'FFFEE2E2', font: 'FF991B1B' },
  Late: { fill: 'FFFEF3C7', font: 'FF92400E' },
  'Half Day': { fill: 'FFDBEAFE', font: 'FF1E40AF' },
  Leave: { fill: 'FFEDE9FE', font: 'FF5B21B6' },
};

const SEED_WORKERS: Worker[] = [
  {
    id: 'W001',
    name: 'Arun Kumar',
    role: 'Machine Operator',
    shift: 'Morning',
    phone: '9876501001',
    dailyWage: 750,
    status: 'Active',
    joinedDate: '2025-01-10',
  },
  {
    id: 'W002',
    name: 'Priya Sharma',
    role: 'Quality Inspector',
    shift: 'General',
    phone: '9876501002',
    dailyWage: 800,
    status: 'Active',
    joinedDate: '2025-02-15',
  },
  {
    id: 'W003',
    name: 'Karthik Raj',
    role: 'Line Supervisor',
    shift: 'Morning',
    phone: '9876501003',
    dailyWage: 950,
    status: 'Active',
    joinedDate: '2024-11-01',
  },
  {
    id: 'W004',
    name: 'Divya Nair',
    role: 'Inventory Clerk',
    shift: 'General',
    phone: '9876501004',
    dailyWage: 650,
    status: 'Active',
    joinedDate: '2025-03-20',
  },
  {
    id: 'W005',
    name: 'Suresh Babu',
    role: 'Dispatch Driver',
    shift: 'Evening',
    phone: '9876501005',
    dailyWage: 700,
    status: 'Active',
    joinedDate: '2025-04-05',
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  googleSheetsUrl:
    'https://script.google.com/macros/s/AKfycbx2FdgNfOMRQAbllY0EXzMRonIRFvOD-4af6rbg9_Ro8vjf_ATGQX_mSIX0xfzgxwUZkg/exec',
  autoSync: true,
  lastSyncAt: '',
  lastSyncStatus: '',
  lastSyncMessage: '',
};

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentMonthISO(): string {
  return getTodayISO().slice(0, 7);
}

function toISODate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekRange(dateISO: string) {
  const raw = /^\d{4}-\d{2}-\d{2}$/.test(String(dateISO || ''))
    ? String(dateISO)
    : getTodayISO();
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  dt.setDate(dt.getDate() - day);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const days = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(dt);
    cur.setDate(dt.getDate() + i);
    days.push({ date: toISODate(cur), label: dayNames[i] });
  }
  return { weekStart: days[0].date, weekEnd: days[6].date, days };
}

function calculateHours(checkIn: string, checkOut: string, status: AttendanceStatus) {
  if (status === 'Absent' || status === 'Leave') {
    return { hours: 0, overtime: 0 };
  }
  if (!checkIn || !checkOut) {
    if (status === 'Half Day') return { hours: 4, overtime: 0 };
    if (status === 'Present' || status === 'Late') {
      return { hours: STANDARD_HOURS, overtime: 0 };
    }
    return { hours: 0, overtime: 0 };
  }
  const [inH, inM] = String(checkIn).split(':').map(Number);
  const [outH, outM] = String(checkOut).split(':').map(Number);
  if ([inH, inM, outH, outM].some((n) => Number.isNaN(n))) {
    return { hours: 0, overtime: 0 };
  }
  const diffMins = outH * 60 + outM - (inH * 60 + inM);
  if (diffMins <= 0) return { hours: 0, overtime: 0 };
  const hours = Math.round((diffMins / 60) * 100) / 100;
  const overtime = Math.max(0, Math.round((hours - STANDARD_HOURS) * 100) / 100);
  return { hours, overtime };
}

function estimatePayForStatus(status: AttendanceStatus, dailyWage: number) {
  const wage = Number(dailyWage) || 0;
  if (status === 'Present' || status === 'Late') return wage;
  if (status === 'Half Day') return wage * 0.5;
  return 0;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getAllWorkersLocal(): Worker[] {
  const existing = localStorage.getItem(KEYS.workers);
  if (existing === null) {
    writeJSON(KEYS.workers, SEED_WORKERS);
    return [...SEED_WORKERS];
  }
  return readJSON<Worker[]>(KEYS.workers, []);
}

function getAllAttendanceLocal(): StoredAttendanceRecord[] {
  return readJSON<StoredAttendanceRecord[]>(KEYS.attendance, []);
}

function getAllAdvancesLocal(): AdvanceRecord[] {
  return readJSON<AdvanceRecord[]>(KEYS.advances, []);
}

function getAllProcurementsLocal(): ProcurementRecord[] {
  return readJSON<ProcurementRecord[]>(KEYS.procurements, []);
}

function getAllVehiclesLocal(): VehicleLogRecord[] {
  return readJSON<VehicleLogRecord[]>(KEYS.vehicles, []);
}

function getAllExportsLocal(): ExportRecord[] {
  return readJSON<ExportRecord[]>(KEYS.exports, []);
}

function getAllInvoicesLocal(): GstInvoice[] {
  return readJSON<GstInvoice[]>(KEYS.invoices, []);
}

function getStoredSettings(): AppSettings {
  const saved = readJSON<Partial<AppSettings>>(KEYS.settings, {});
  const oldUrls = new Set([
    'https://script.google.com/macros/s/AKfycbzCVIBdGLVuPAXp8pqdf7y0DXNEMbnHfTW4d7fnQzP45YxWIBNg94mMP-m--_rqiIgGWw/exec',
    'https://script.google.com/macros/s/AKfycbxF1wcgt-7cnp09yATXxUhrE6I8yYRVt0qnERwMjYmQdBbh8qcvcCjQ-ISbwQTzVbk4pg/exec',
  ]);
  const savedUrl = saved.googleSheetsUrl?.trim() || '';
  const useDefault = !savedUrl || oldUrls.has(savedUrl);
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    googleSheetsUrl: useDefault ? DEFAULT_SETTINGS.googleSheetsUrl : savedUrl,
    autoSync: useDefault ? DEFAULT_SETTINGS.autoSync : Boolean(saved.autoSync),
  };
}

function getStorageBytes(): number {
  return Object.values(KEYS).reduce((total, key) => {
    const val = localStorage.getItem(key) || '';
    return total + new Blob([val]).size;
  }, 0);
}

function computeWeekly(
  workers: Worker[],
  attendance: StoredAttendanceRecord[],
  advances: AdvanceRecord[],
  dateOrWeekStart: string
): WeeklySummaryResponse {
  const { weekStart, weekEnd, days } = getWeekRange(dateOrWeekStart);
  const dateSet = new Set(days.map((d) => d.date));
  const weekRecords = attendance.filter((r) => dateSet.has(r.date));
  const weekAdvances = advances.filter((a) => dateSet.has(a.date));
  const recordedDates = new Set(weekRecords.map((r) => r.date));

  const workerSummaries = workers.map((w) => {
    const recByDate = new Map(
      weekRecords.filter((r) => r.workerId === w.id).map((r) => [r.date, r])
    );
    const workerAdvRows = weekAdvances.filter((a) => a.workerId === w.id);
    const isSalarySettlement = (note?: string) =>
      String(note || '').trim().startsWith('[Weekly Salary Paid');
    const workerRealAdvance = workerAdvRows
      .filter((a) => !isSalarySettlement(a.notes))
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const workerSettledSalary = workerAdvRows
      .filter((a) => isSalarySettlement(a.notes))
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalHours = 0;
    let overtime = 0;
    let weeklyPay = 0;

    const dayCells = days.map((d) => {
      const rec = recByDate.get(d.date);
      if (rec) {
        if (rec.status === 'Present') present++;
        else if (rec.status === 'Late') late++;
        else if (rec.status === 'Half Day') halfDay++;
        else if (rec.status === 'Leave') leave++;
        else if (rec.status === 'Absent') absent++;

        totalHours += Number(rec.hours) || 0;
        overtime += Number(rec.overtime) || 0;
        weeklyPay += estimatePayForStatus(rec.status, w.dailyWage);
      }
      return {
        date: d.date,
        label: d.label,
        status: (rec?.status || '') as AttendanceStatus | '',
        hours: rec?.hours || 0,
      };
    });

    const totalMarked = present + late + halfDay + leave + absent;
    const weightedPresent = present + late + halfDay * 0.5;
    const attendanceRate =
      totalMarked > 0 ? Math.round((weightedPresent / totalMarked) * 1000) / 10 : 0;

    const roundedPay = Math.round(weeklyPay * 100) / 100;
    const roundedAdv = Math.round(workerRealAdvance * 100) / 100;
    const roundedSettled = Math.round(workerSettledSalary * 100) / 100;
    const netPay = Math.max(
      0,
      Math.round((roundedPay - roundedAdv - roundedSettled) * 100) / 100
    );

    return {
      workerId: w.id,
      name: w.name,
      role: w.role,
      shift: w.shift || 'General',
      status: w.status,
      dailyWage: Number(w.dailyWage) || 0,
      days: dayCells,
      present,
      late,
      halfDay,
      leave,
      absent,
      totalMarked,
      attendanceRate,
      totalHours: Math.round(totalHours * 100) / 100,
      overtime: Math.round(overtime * 100) / 100,
      weeklyPay: roundedPay,
      advance: roundedAdv,
      netPay,
    };
  });

  const totals = workerSummaries.reduce(
    (acc, s) => ({
      present: acc.present + s.present,
      late: acc.late + s.late,
      halfDay: acc.halfDay + s.halfDay,
      leave: acc.leave + s.leave,
      absent: acc.absent + s.absent,
      totalHours: Math.round((acc.totalHours + s.totalHours) * 100) / 100,
      overtime: Math.round((acc.overtime + s.overtime) * 100) / 100,
      weeklyPay: Math.round((acc.weeklyPay + s.weeklyPay) * 100) / 100,
      advance: Math.round((acc.advance + s.advance) * 100) / 100,
      netPay: Math.round((acc.netPay + s.netPay) * 100) / 100,
    }),
    {
      present: 0,
      late: 0,
      halfDay: 0,
      leave: 0,
      absent: 0,
      totalHours: 0,
      overtime: 0,
      weeklyPay: 0,
      advance: 0,
      netPay: 0,
    }
  );

  return {
    weekStart,
    weekEnd,
    days,
    daysRecorded: recordedDates.size,
    totals,
    workers: workerSummaries,
  };
}

function computeMonthly(
  workers: Worker[],
  attendance: StoredAttendanceRecord[],
  advances: AdvanceRecord[],
  month: string
): MonthlySummaryResponse {
  const monthRecords = attendance.filter((r) => String(r.date).startsWith(month));
  const monthAdvances = advances.filter((a) => String(a.date).startsWith(month));
  const dailyMap = new Map<
    string,
    {
      date: string;
      present: number;
      late: number;
      halfDay: number;
      leave: number;
      absent: number;
      total: number;
    }
  >();

  const workerSummaries = workers.map((w) => {
    const recs = monthRecords.filter((r) => r.workerId === w.id);
    const workerAdvance = monthAdvances
      .filter((a) => a.workerId === w.id)
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalHours = 0;
    let overtime = 0;
    let estimatedPay = 0;

    for (const r of recs) {
      if (r.status === 'Present') present++;
      else if (r.status === 'Late') late++;
      else if (r.status === 'Half Day') halfDay++;
      else if (r.status === 'Leave') leave++;
      else if (r.status === 'Absent') absent++;

      totalHours += Number(r.hours) || 0;
      overtime += Number(r.overtime) || 0;
      estimatedPay += estimatePayForStatus(r.status, w.dailyWage);

      if (!dailyMap.has(r.date)) {
        dailyMap.set(r.date, {
          date: r.date,
          present: 0,
          late: 0,
          halfDay: 0,
          leave: 0,
          absent: 0,
          total: 0,
        });
      }
      const d = dailyMap.get(r.date)!;
      d.total++;
      if (r.status === 'Present') d.present++;
      else if (r.status === 'Late') d.late++;
      else if (r.status === 'Half Day') d.halfDay++;
      else if (r.status === 'Leave') d.leave++;
      else if (r.status === 'Absent') d.absent++;
    }

    const totalMarked = present + late + halfDay + leave + absent;
    const weightedPresent = present + late + halfDay * 0.5;
    const attendanceRate =
      totalMarked > 0 ? Math.round((weightedPresent / totalMarked) * 1000) / 10 : 0;

    const roundedPay = Math.round(estimatedPay * 100) / 100;
    const roundedAdv = Math.round(workerAdvance * 100) / 100;
    const netPay = Math.round((roundedPay - roundedAdv) * 100) / 100;

    return {
      workerId: w.id,
      name: w.name,
      role: w.role,
      shift: w.shift || 'General',
      status: w.status,
      dailyWage: Number(w.dailyWage) || 0,
      present,
      late,
      halfDay,
      leave,
      absent,
      totalMarked,
      attendanceRate,
      totalHours: Math.round(totalHours * 100) / 100,
      overtime: Math.round(overtime * 100) / 100,
      estimatedPay: roundedPay,
      advance: roundedAdv,
      netPay,
    };
  });

  const totals = workerSummaries.reduce(
    (acc, s) => ({
      present: acc.present + s.present,
      late: acc.late + s.late,
      halfDay: acc.halfDay + s.halfDay,
      leave: acc.leave + s.leave,
      absent: acc.absent + s.absent,
      totalHours: Math.round((acc.totalHours + s.totalHours) * 100) / 100,
      overtime: Math.round((acc.overtime + s.overtime) * 100) / 100,
      estimatedPay: Math.round((acc.estimatedPay + s.estimatedPay) * 100) / 100,
      advance: Math.round((acc.advance + s.advance) * 100) / 100,
      netPay: Math.round((acc.netPay + s.netPay) * 100) / 100,
    }),
    {
      present: 0,
      late: 0,
      halfDay: 0,
      leave: 0,
      absent: 0,
      totalHours: 0,
      overtime: 0,
      estimatedPay: 0,
      advance: 0,
      netPay: 0,
    }
  );

  const daily = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return { month, daysRecorded: daily.length, totals, workers: workerSummaries, daily };
}

function styleHeaderRow(row: ExcelJS.Row, bgArgb = 'FF163723') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = { bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } } };
  });
}

async function fetchDatasetForExport() {
  if (await isRemoteDbActive()) {
    const [wRes, aRes, advRes, pRes, vRes, eRes, expRes, stkRes] = await Promise.all([
      apiFetch<{ workers: Worker[] }>('/api/workers'),
      apiFetch<{ records: StoredAttendanceRecord[] }>('/api/attendance'),
      apiFetch<{ advances: AdvanceRecord[] }>('/api/advances'),
      apiFetch<{ procurements: ProcurementRecord[] }>('/api/procurements'),
      apiFetch<{ logs: VehicleLogRecord[] }>('/api/vehicles'),
      apiFetch<{ exports: ExportRecord[] }>('/api/exports'),
      apiFetch<{ expenses: DailyExpenseRecord[] }>('/api/expenses'),
      apiFetch<{ stocks: StockLogRecord[] }>('/api/stocks'),
    ]);
    return {
      workers: wRes.workers,
      attendance: aRes.records,
      advances: advRes.advances,
      procurements: pRes.procurements,
      vehicles: vRes.logs,
      exports: eRes.exports,
      expenses: expRes.expenses,
      stocks: stkRes.stocks,
    };
  }
  return {
    workers: getAllWorkersLocal(),
    attendance: getAllAttendanceLocal(),
    advances: getAllAdvancesLocal(),
    procurements: getAllProcurementsLocal(),
    vehicles: getAllVehiclesLocal(),
    exports: getAllExportsLocal(),
    expenses: readJSON<DailyExpenseRecord[]>(KEYS.expenses, []),
    stocks: readJSON<StockLogRecord[]>(KEYS.stocks, []),
  };
}

async function generateExcelBlob(): Promise<Blob> {
  const {
    workers,
    attendance,
    advances,
    procurements,
    vehicles,
    exports: exportRows,
    expenses,
    stocks,
  } = await fetchDatasetForExport();
  const month = getCurrentMonthISO();

  const wb = new ExcelJS.Workbook();
  wb.creator = `${COMPANY_NAME} (${COMPANY_OWNER})`;
  wb.created = new Date();
  wb.modified = new Date();

  // 1. Workers
  const workersSheet = wb.addWorksheet('Workers', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  workersSheet.columns = [
    { header: 'Worker ID', key: 'id', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Role', key: 'role', width: 20 },
    { header: 'Shift', key: 'shift', width: 12 },
    { header: 'Phone', key: 'phone', width: 16 },
    { header: 'Daily Wage', key: 'dailyWage', width: 14 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Joined Date', key: 'joinedDate', width: 14 },
  ];
  styleHeaderRow(workersSheet.getRow(1), 'FF163723');
  workers.forEach((w) => {
    const row = workersSheet.addRow(w);
    row.getCell('dailyWage').numFmt = '#,##0.00';
  });

  // 2. Attendance
  const attendanceSheet = wb.addWorksheet('Attendance', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  attendanceSheet.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Worker Name', key: 'workerName', width: 22 },
    { header: 'Shift', key: 'shift', width: 12 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Check In', key: 'checkIn', width: 11 },
    { header: 'Check Out', key: 'checkOut', width: 11 },
    { header: 'Hours', key: 'hours', width: 10 },
    { header: 'Overtime (hrs)', key: 'overtime', width: 14 },
    { header: 'Notes', key: 'notes', width: 28 },
  ];
  styleHeaderRow(attendanceSheet.getRow(1), 'FF26693E');
  [...attendance]
    .sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : a.workerId.localeCompare(b.workerId)
    )
    .forEach((rec) => {
      const row = attendanceSheet.addRow(rec);
      const style = STATUS_STYLES[rec.status];
      if (style) {
        const cell = row.getCell('status');
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
        cell.font = { bold: true, color: { argb: style.font } };
      }
    });

  // 3. Advances
  const advancesSheet = wb.addWorksheet('Advances', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  advancesSheet.columns = [
    { header: 'Advance ID', key: 'id', width: 14 },
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Worker Name', key: 'workerName', width: 22 },
    { header: 'Amount', key: 'amount', width: 14 },
    { header: 'Reason / Notes', key: 'notes', width: 32 },
  ];
  styleHeaderRow(advancesSheet.getRow(1), 'FFB45309');
  advances.forEach((adv) => {
    const row = advancesSheet.addRow(adv);
    row.getCell('amount').numFmt = '#,##0.00';
  });

  // 4. Weekly Summary
  const weekly = computeWeekly(workers, attendance, advances, getTodayISO());
  const weeklySheet = wb.addWorksheet('Weekly Summary', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });
  weeklySheet.columns = [
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Shift', key: 'shift', width: 11 },
    { header: 'Present', key: 'present', width: 9 },
    { header: 'Absent', key: 'absent', width: 9 },
    { header: 'Hours', key: 'totalHours', width: 9 },
    { header: 'Gross Pay', key: 'weeklyPay', width: 13 },
    { header: 'Advance', key: 'advance', width: 13 },
    { header: 'Net Payable', key: 'netPay', width: 14 },
  ];
  weeklySheet.spliceRows(1, 0, [
    `${COMPANY_NAME} — Weekly Salary (${weekly.weekStart} to ${weekly.weekEnd})`,
  ]);
  weeklySheet.mergeCells('A1:I1');
  styleHeaderRow(weeklySheet.getRow(2), 'FF1D4ED8');
  weekly.workers.forEach((s) => {
    const row = weeklySheet.addRow({
      workerId: s.workerId,
      name: s.name,
      shift: s.shift,
      present: s.present + s.late,
      absent: s.absent,
      totalHours: s.totalHours,
      weeklyPay: s.weeklyPay,
      advance: s.advance,
      netPay: s.netPay,
    });
    row.getCell('weeklyPay').numFmt = '#,##0.00';
    row.getCell('advance').numFmt = '#,##0.00';
    row.getCell('netPay').numFmt = '#,##0.00';
  });

  // 5. Monthly Summary
  const summarySheet = wb.addWorksheet('Monthly Summary', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });
  summarySheet.columns = [
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Present', key: 'present', width: 10 },
    { header: 'Absent', key: 'absent', width: 9 },
    { header: 'Total Hours', key: 'totalHours', width: 11 },
    { header: 'Gross Salary', key: 'estimatedPay', width: 14 },
    { header: 'Advance', key: 'advance', width: 13 },
    { header: 'Net Payable', key: 'netPay', width: 14 },
  ];
  summarySheet.spliceRows(1, 0, [`${COMPANY_NAME} — Monthly Summary (${month})`]);
  summarySheet.mergeCells('A1:H1');
  styleHeaderRow(summarySheet.getRow(2), 'FF0F766E');
  computeMonthly(workers, attendance, advances, month).workers.forEach((s) => {
    const row = summarySheet.addRow(s);
    row.getCell('estimatedPay').numFmt = '#,##0.00';
    row.getCell('advance').numFmt = '#,##0.00';
    row.getCell('netPay').numFmt = '#,##0.00';
  });

  // 6. Husk Purchase (மட்ட கொழுமுதல்)
  const procSheet = wb.addWorksheet('Husk Purchase', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  procSheet.columns = [
    { header: 'ID', key: 'id', width: 12 },
    { header: 'Date', key: 'date', width: 13 },
    { header: 'Supplier', key: 'supplierName', width: 20 },
    { header: 'Phone', key: 'supplierPhone', width: 15 },
    { header: 'Place', key: 'place', width: 16 },
    { header: 'Qty', key: 'quantity', width: 10 },
    { header: 'Unit', key: 'unit', width: 10 },
    { header: 'Total', key: 'totalAmount', width: 16 },
    { header: 'Paid', key: 'paidAmount', width: 16 },
    { header: 'Balance', key: 'balanceAmount', width: 16 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];
  styleHeaderRow(procSheet.getRow(1), 'FF744727');
  procurements.forEach((p) => {
    const row = procSheet.addRow(p);
    row.getCell('totalAmount').numFmt = '#,##0.00';
    row.getCell('paidAmount').numFmt = '#,##0.00';
    row.getCell('balanceAmount').numFmt = '#,##0.00';
  });

  // 7. Vehicle Diesel & Services
  const vehSheet = wb.addWorksheet('Vehicle Diesel & Service', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  vehSheet.columns = [
    { header: 'ID', key: 'id', width: 12 },
    { header: 'Date', key: 'date', width: 13 },
    { header: 'Category', key: 'category', width: 11 },
    { header: 'Vehicle No', key: 'vehicleNo', width: 15 },
    { header: 'Liters', key: 'liters', width: 10 },
    { header: 'Service Type', key: 'serviceType', width: 20 },
    { header: 'Bunk / Workshop', key: 'workshopOrBunk', width: 18 },
    { header: 'Total', key: 'totalAmount', width: 13 },
    { header: 'Paid', key: 'paidAmount', width: 13 },
    { header: 'Balance', key: 'balanceAmount', width: 13 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];
  styleHeaderRow(vehSheet.getRow(1), 'FF4A2E1D');
  vehicles.forEach((v) => {
    const row = vehSheet.addRow(v);
    row.getCell('totalAmount').numFmt = '#,##0.00';
    row.getCell('paidAmount').numFmt = '#,##0.00';
    row.getCell('balanceAmount').numFmt = '#,##0.00';
  });

  // 8. Exports (Peat Cake, Panji Kattu, Coir)
  const expSheet = wb.addWorksheet('Exports', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  expSheet.columns = [
    { header: 'ID', key: 'id', width: 12 },
    { header: 'Date', key: 'date', width: 13 },
    { header: 'Type', key: 'exportType', width: 15 },
    { header: 'Buyer / Party', key: 'buyerName', width: 20 },
    { header: 'Phone', key: 'buyerPhone', width: 15 },
    { header: 'Qty', key: 'quantity', width: 10 },
    { header: 'Unit', key: 'unit', width: 10 },
    { header: 'Rate', key: 'rate', width: 11 },
    { header: 'Total', key: 'totalAmount', width: 13 },
    { header: 'Paid', key: 'paidAmount', width: 13 },
    { header: 'Balance', key: 'balanceAmount', width: 13 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];
  styleHeaderRow(expSheet.getRow(1), 'FF1F5433');
  exportRows.forEach((ex) => {
    const row = expSheet.addRow(ex);
    row.getCell('totalAmount').numFmt = '#,##0.00';
    row.getCell('paidAmount').numFmt = '#,##0.00';
    row.getCell('balanceAmount').numFmt = '#,##0.00';
  });

  // 9. Daily Expenses
  const dailyExpSheet = wb.addWorksheet('Daily Expenses', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  dailyExpSheet.columns = [
    { header: 'ID', key: 'id', width: 12 },
    { header: 'Date', key: 'date', width: 13 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Description', key: 'description', width: 24 },
    { header: 'Paid To', key: 'paidTo', width: 18 },
    { header: 'Status', key: 'paymentStatus', width: 12 },
    { header: 'Amount', key: 'amount', width: 15 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];
  styleHeaderRow(dailyExpSheet.getRow(1), 'FF991B1B');
  expenses.forEach((e) => {
    const row = dailyExpSheet.addRow({
      ...e,
      paymentStatus: e.paymentStatus === 'Pending' ? 'Pending' : 'Paid',
    });
    row.getCell('amount').numFmt = '#,##0.00';
  });

  // 10. Daily Stock
  const stockSheet = wb.addWorksheet('Daily Stock', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  stockSheet.columns = [
    { header: 'ID', key: 'id', width: 12 },
    { header: 'Date', key: 'date', width: 13 },
    { header: 'Item', key: 'item', width: 18 },
    { header: 'Movement', key: 'movement', width: 11 },
    { header: 'Qty', key: 'quantity', width: 12 },
    { header: 'Unit', key: 'unit', width: 11 },
    { header: 'Party / Source', key: 'partyOrSource', width: 20 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];
  styleHeaderRow(stockSheet.getRow(1), 'FF065F46');
  stocks.forEach((s) => {
    stockSheet.addRow({
      ...s,
      item:
        s.item === 'peat_cake'
          ? 'Coco Peat Cake'
          : s.item === 'coir_bundle'
          ? 'Coir Bundle'
          : 'Coir',
      movement: s.movement === 'in' ? 'IN' : 'OUT',
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function postToGoogleSheets(monthOverride?: string) {
  const settings = getStoredSettings();
  const url = settings.googleSheetsUrl.trim();
  if (!url) throw new Error('Google Sheets Web App URL is not configured.');
  if (!url.startsWith('https://script.google.com/')) {
    throw new Error(
      'URL must be a deployed Google Apps Script Web App URL (https://script.google.com/...).'
    );
  }
  const { workers, attendance, advances, procurements, vehicles, exports: exportRows } =
    await fetchDatasetForExport();
  const month = monthOverride || getCurrentMonthISO();
  const weekly = computeWeekly(workers, attendance, advances, getTodayISO());
  const summary = computeMonthly(workers, attendance, advances, month);

  await fetch(url, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      syncedAt: new Date().toISOString(),
      month,
      weekStart: weekly.weekStart,
      weekEnd: weekly.weekEnd,
      workers,
      attendance,
      advances,
      weeklySummary: weekly.workers,
      summary: summary.workers,
      procurements,
      vehicles,
      exports: exportRows,
    }),
  });

  const nextSettings: AppSettings = {
    ...settings,
    lastSyncAt: new Date().toISOString(),
    lastSyncStatus: 'success',
    lastSyncMessage: `Synced all 8 sheets (${workers.length} workers, ${attendance.length} attendance, ${procurements.length} husk, ${vehicles.length} vehicle, ${exportRows.length} exports).`,
  };
  writeJSON(KEYS.settings, nextSettings);
  return {
    ok: true,
    workersCount: workers.length,
    attendanceCount: attendance.length,
    settings: nextSettings,
  };
}

function autoSyncIfEnabled(month?: string) {
  const s = getStoredSettings();
  if (s.autoSync && s.googleSheetsUrl) {
    postToGoogleSheets(month).catch(() => {});
  }
}

export const api = {
  getCurrentSession: async (): Promise<AdminInfo | null> => {
    localStorage.removeItem(KEYS.session);
    const sess = readSession();
    if (!sess) return null;
    const now = Date.now();
    if (!sess.lastActiveAt || now - sess.lastActiveAt > SESSION_IDLE_TIMEOUT_MS) {
      clearSession();
      return null;
    }
    if (await isRemoteDbActive()) {
      try {
        const res = await apiFetch<{ admin: AdminInfo }>('/api/auth');
        writeSession({ ...sess, lastActiveAt: now });
        return res.admin;
      } catch {
        clearSession();
        return null;
      }
    }
    const auth = await loadOrInitAuth();
    writeSession({ ...sess, lastActiveAt: now });
    return toAdminInfo(auth);
  },

  touchSession: () => {
    const sess = readSession();
    if (sess) writeSession({ ...sess, lastActiveAt: Date.now() });
  },

  login: async (username: string, password: string): Promise<AdminInfo> => {
    const now = Date.now();
    const lock = getLockoutState();
    if (lock.lockedUntil && now < lock.lockedUntil) {
      const remainingSecs = Math.ceil((lock.lockedUntil - now) / 1000);
      const mins = Math.floor(remainingSecs / 60);
      const secs = remainingSecs % 60;
      const waitText = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
      throw new Error(`Too many failed attempts. Try again in ${waitText}.`);
    }

    if (await isRemoteDbActive()) {
      try {
        const res = await apiFetch<{ token: string; admin: AdminInfo }>('/api/auth', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        clearLockout();
        writeSession({
          username: res.admin.username,
          token: res.token,
          loggedInAt: new Date().toISOString(),
          lastActiveAt: now,
        });
        return res.admin;
      } catch (err) {
        const nextAttempts = (lock.lockedUntil && now >= lock.lockedUntil ? 0 : lock.attempts) + 1;
        if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
          setLockoutState({ attempts: nextAttempts, lockedUntil: now + LOCKOUT_DURATION_MS });
          throw new Error('Too many failed attempts. Account locked for 5 minutes.');
        }
        setLockoutState({ attempts: nextAttempts, lockedUntil: 0 });
        throw err;
      }
    }

    const auth = await loadOrInitAuth();
    const userOk =
      String(username || '').trim().toLowerCase() === auth.username.toLowerCase();
    const hash = await sha256(String(password || ''));

    if (!userOk || hash !== auth.passwordHash) {
      const nextAttempts = (lock.lockedUntil && now >= lock.lockedUntil ? 0 : lock.attempts) + 1;
      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        setLockoutState({ attempts: nextAttempts, lockedUntil: now + LOCKOUT_DURATION_MS });
        throw new Error('Too many failed attempts. Account locked for 5 minutes.');
      }
      setLockoutState({ attempts: nextAttempts, lockedUntil: 0 });
      const left = MAX_LOGIN_ATTEMPTS - nextAttempts;
      throw new Error(
        `Invalid username or password. ${left} attempt${left === 1 ? '' : 's'} remaining.`
      );
    }

    clearLockout();
    writeSession({
      username: auth.username,
      loggedInAt: new Date().toISOString(),
      lastActiveAt: now,
    });
    return toAdminInfo(auth);
  },

  logout: () => {
    clearSession();
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<AdminInfo> => {
    if (await isRemoteDbActive()) {
      throw new Error(
        'When connected to TiDB on Vercel, update ADMIN_PASSWORD in Vercel Environment Variables.'
      );
    }
    const auth = await loadOrInitAuth();
    const currentHash = await sha256(String(currentPassword || ''));
    if (currentHash !== auth.passwordHash) {
      throw new Error('Current password is incorrect.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    const updated: StoredAuth = {
      username: auth.username,
      passwordHash: await sha256(newPassword),
      isDefaultPassword: false,
      updatedAt: new Date().toISOString(),
    };
    writeJSON(KEYS.auth, updated);
    return toAdminInfo(updated);
  },

  getHealth: async (): Promise<HealthInfo> => {
    const remote = await isRemoteDbActive();
    return {
      ok: true,
      dbConnected: remote,
      mode: remote ? 'tidb' : 'localStorage',
      companyName: COMPANY_NAME,
      ownerName: COMPANY_OWNER,
      spreadsheetPath: remote
        ? 'TiDB Serverless (5 GB Cloud MySQL)'
        : 'Browser Storage (localStorage)',
      fileSizeBytes: getStorageBytes(),
      lastModified: new Date().toISOString(),
    };
  },

  // Workers
  getWorkers: async () => {
    if (await isRemoteDbActive()) return apiFetch<{ workers: Worker[] }>('/api/workers');
    return { workers: getAllWorkersLocal() };
  },

  addWorker: async (payload: Partial<Worker>) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ worker: Worker }>('/api/workers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      autoSyncIfEnabled();
      return res;
    }
    const workers = getAllWorkersLocal();
    const maxNum = workers.reduce((acc, w) => {
      const m = String(w.id).match(/^W(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = payload.id?.trim() || `W${String(maxNum + 1).padStart(3, '0')}`;
    if (workers.some((w) => w.id.toLowerCase() === id.toLowerCase())) {
      throw new Error(`Worker ID "${id}" already exists.`);
    }
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Worker name is required.');

    const worker: Worker = {
      id,
      name,
      role: String(payload.role || '').trim(),
      shift: String(payload.shift || '').trim() || 'General',
      phone: String(payload.phone || '').trim(),
      dailyWage: Number(payload.dailyWage) || 0,
      status: payload.status === 'Inactive' ? 'Inactive' : 'Active',
      joinedDate: payload.joinedDate || getTodayISO(),
    };
    workers.push(worker);
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { worker };
  },

  updateWorker: async (id: string, payload: Partial<Worker>) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ worker: Worker }>(
        `/api/workers?id=${encodeURIComponent(id)}`,
        { method: 'PUT', body: JSON.stringify(payload) }
      );
      autoSyncIfEnabled();
      return res;
    }
    const workers = getAllWorkersLocal();
    const idx = workers.findIndex((w) => w.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Worker not found.');
    const cur = workers[idx];
    const updated: Worker = {
      ...cur,
      name: payload.name !== undefined ? String(payload.name).trim() : cur.name,
      role: payload.role !== undefined ? String(payload.role).trim() : cur.role,
      shift:
        payload.shift !== undefined
          ? String(payload.shift).trim() || 'General'
          : cur.shift,
      phone: payload.phone !== undefined ? String(payload.phone).trim() : cur.phone,
      dailyWage:
        payload.dailyWage !== undefined ? Number(payload.dailyWage) || 0 : cur.dailyWage,
      status:
        payload.status !== undefined
          ? payload.status === 'Inactive'
            ? 'Inactive'
            : 'Active'
          : cur.status,
      joinedDate: payload.joinedDate !== undefined ? payload.joinedDate : cur.joinedDate,
    };
    if (!updated.name) throw new Error('Worker name is required.');
    workers[idx] = updated;
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { worker: updated };
  },

  deleteWorker: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/workers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      autoSyncIfEnabled();
      return { ok: true };
    }
    const workers = getAllWorkersLocal();
    const idx = workers.findIndex((w) => w.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Worker not found.');
    workers.splice(idx, 1);
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { ok: true };
  },

  // Advances
  getAdvances: async () => {
    if (await isRemoteDbActive()) return apiFetch<{ advances: AdvanceRecord[] }>('/api/advances');
    const sorted = [...getAllAdvancesLocal()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { advances: sorted };
  },

  addAdvance: async (payload: {
    workerId: string;
    date: string;
    amount: number;
    notes: string;
  }) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ advance: AdvanceRecord }>('/api/advances', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      autoSyncIfEnabled(res.advance.date.slice(0, 7));
      return res;
    }
    const workers = getAllWorkersLocal();
    const worker = workers.find((w) => w.id === payload.workerId);
    if (!worker) throw new Error('Please select a valid worker.');
    const amount = Number(payload.amount);
    if (!amount || amount <= 0) throw new Error('Advance amount must be greater than 0.');
    const advances = getAllAdvancesLocal();
    const maxNum = advances.reduce((acc, a) => {
      const m = String(a.id).match(/^ADV(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.date || ''))
      ? payload.date
      : getTodayISO();

    const advance: AdvanceRecord = {
      id: `ADV${String(maxNum + 1).padStart(3, '0')}`,
      date,
      workerId: worker.id,
      workerName: worker.name,
      amount: Math.round(amount * 100) / 100,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    advances.push(advance);
    writeJSON(KEYS.advances, advances);
    autoSyncIfEnabled(date.slice(0, 7));
    return { advance };
  },

  deleteAdvance: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/advances?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      autoSyncIfEnabled();
      return { ok: true };
    }
    const advances = getAllAdvancesLocal();
    const idx = advances.findIndex((a) => a.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Advance record not found.');
    advances.splice(idx, 1);
    writeJSON(KEYS.advances, advances);
    autoSyncIfEnabled();
    return { ok: true };
  },

  // Attendance
  getAttendance: async (date: string) => {
    const targetDate = date || getTodayISO();
    let workers: Worker[] = [];
    let dayRecords: StoredAttendanceRecord[] = [];
    if (await isRemoteDbActive()) {
      const [wRes, aRes] = await Promise.all([
        apiFetch<{ workers: Worker[] }>('/api/workers'),
        apiFetch<{ records: StoredAttendanceRecord[] }>(
          `/api/attendance?date=${encodeURIComponent(targetDate)}`
        ),
      ]);
      workers = wRes.workers.filter((w) => w.status === 'Active');
      dayRecords = aRes.records;
    } else {
      workers = getAllWorkersLocal().filter((w) => w.status === 'Active');
      dayRecords = getAllAttendanceLocal().filter((r) => r.date === targetDate);
    }

    const recordsByWorker = new Map(dayRecords.map((r) => [r.workerId, r]));
    const entries: AttendanceEntry[] = workers.map((w) => {
      const rec = recordsByWorker.get(w.id);
      return {
        workerId: w.id,
        workerName: w.name,
        role: w.role,
        shift: rec?.shift || w.shift || 'General',
        dailyWage: w.dailyWage,
        date: targetDate,
        status: (rec?.status || '') as AttendanceStatus | '',
        checkIn: rec?.checkIn || '',
        checkOut: rec?.checkOut || '',
        hours: rec?.hours || 0,
        overtime: rec?.overtime || 0,
        notes: rec?.notes || '',
        updatedAt: rec?.updatedAt || '',
        isSaved: Boolean(rec),
      };
    });
    return { date: targetDate, entries };
  },

  saveAttendanceBulk: async (
    date: string,
    records: Array<{
      workerId: string;
      status: string;
      shift?: string;
      checkIn: string;
      checkOut: string;
      notes: string;
    }>
  ) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ date: string; savedCount: number }>('/api/attendance', {
        method: 'POST',
        body: JSON.stringify({ date, records }),
      });
      autoSyncIfEnabled(date.slice(0, 7));
      return res;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Valid date (YYYY-MM-DD) is required.');
    }
    const workers = getAllWorkersLocal();
    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const recordMap = new Map(
      getAllAttendanceLocal().map((r) => [`${r.date}__${r.workerId}`, r])
    );
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

    let savedCount = 0;
    for (const item of records) {
      const worker = workerMap.get(item.workerId);
      if (!worker) continue;
      if (!VALID_STATUSES.includes(item.status as AttendanceStatus)) continue;
      const status = item.status as AttendanceStatus;
      const checkIn =
        status === 'Absent' || status === 'Leave' ? '' : String(item.checkIn || '').trim();
      const checkOut =
        status === 'Absent' || status === 'Leave' ? '' : String(item.checkOut || '').trim();
      const { hours, overtime } = calculateHours(checkIn, checkOut, status);

      recordMap.set(`${date}__${worker.id}`, {
        date,
        workerId: worker.id,
        workerName: worker.name,
        shift: String(item.shift || worker.shift || 'General').trim(),
        status,
        checkIn,
        checkOut,
        hours,
        overtime,
        notes: String(item.notes || '').trim(),
        updatedAt: nowStamp,
      });
      savedCount++;
    }

    writeJSON(KEYS.attendance, Array.from(recordMap.values()));
    autoSyncIfEnabled(date.slice(0, 7));
    return { date, savedCount };
  },

  // Summaries
  getWeeklySummary: async (weekStart: string) => {
    if (await isRemoteDbActive()) {
      const [wRes, aRes, advRes] = await Promise.all([
        apiFetch<{ workers: Worker[] }>('/api/workers'),
        apiFetch<{ records: StoredAttendanceRecord[] }>('/api/attendance'),
        apiFetch<{ advances: AdvanceRecord[] }>('/api/advances'),
      ]);
      return computeWeekly(wRes.workers, aRes.records, advRes.advances, weekStart);
    }
    return computeWeekly(
      getAllWorkersLocal(),
      getAllAttendanceLocal(),
      getAllAdvancesLocal(),
      weekStart
    );
  },

  getSummary: async (month: string) => {
    if (await isRemoteDbActive()) {
      const [wRes, aRes, advRes] = await Promise.all([
        apiFetch<{ workers: Worker[] }>('/api/workers'),
        apiFetch<{ records: StoredAttendanceRecord[] }>('/api/attendance'),
        apiFetch<{ advances: AdvanceRecord[] }>('/api/advances'),
      ]);
      return computeMonthly(wRes.workers, aRes.records, advRes.advances, month);
    }
    return computeMonthly(
      getAllWorkersLocal(),
      getAllAttendanceLocal(),
      getAllAdvancesLocal(),
      month
    );
  },

  getMonthlyMatrix: async (month: string): Promise<MonthlyMatrixResponse> => {
    const safeMonth = /^\d{4}-\d{2}$/.test(month) ? month : getTodayISO().slice(0, 7);
    const [year, mon] = safeMonth.split('-').map(Number);
    const daysInMonth = new Date(year, mon, 0).getDate();
    const weekdayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const days: MonthlyMatrixDay[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, mon - 1, d);
      const dow = dt.getDay();
      const iso = `${year}-${String(mon).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ day: d, date: iso, weekday: weekdayLetters[dow], isSunday: dow === 0 });
    }

    let workers: Worker[];
    let records: StoredAttendanceRecord[];
    if (await isRemoteDbActive()) {
      const [wRes, aRes] = await Promise.all([
        apiFetch<{ workers: Worker[] }>('/api/workers'),
        apiFetch<{ records: StoredAttendanceRecord[] }>('/api/attendance'),
      ]);
      workers = wRes.workers;
      records = aRes.records;
    } else {
      workers = getAllWorkersLocal();
      records = getAllAttendanceLocal();
    }

    const monthRecords = records.filter((r) => String(r.date || '').startsWith(safeMonth));
    const recByWorker = new Map<string, Record<string, AttendanceStatus>>();
    for (const r of monthRecords) {
      if (!recByWorker.has(r.workerId)) recByWorker.set(r.workerId, {});
      recByWorker.get(r.workerId)![r.date] = r.status;
    }

    const rows: MonthlyMatrixRow[] = workers
      .filter((w) => w.status === 'Active' || recByWorker.has(w.id))
      .map((w) => {
        const byDate = recByWorker.get(w.id) || {};
        let present = 0;
        let late = 0;
        let halfDay = 0;
        let leave = 0;
        let absent = 0;
        for (const status of Object.values(byDate)) {
          if (status === 'Present') present++;
          else if (status === 'Late') late++;
          else if (status === 'Half Day') halfDay++;
          else if (status === 'Leave') leave++;
          else if (status === 'Absent') absent++;
        }
        const totalDays = Math.round((present + late + halfDay * 0.5) * 10) / 10;
        return {
          workerId: w.id,
          name: w.name,
          role: w.role || '',
          status: w.status,
          byDate,
          present,
          late,
          halfDay,
          leave,
          absent,
          totalDays,
        };
      });

    return { month: safeMonth, days, rows };
  },

  downloadMonthlyMatrixExcel: async (month: string) => {
    const matrix = await api.getMonthlyMatrix(month);
    const wb = new ExcelJS.Workbook();
    wb.creator = COMPANY_NAME;
    const ws = wb.addWorksheet(`Attendance ${matrix.month}`);

    const headerRow = ws.addRow([
      'Worker Name',
      ...matrix.days.map((d) => `${d.day} (${d.weekday})`),
      'P',
      'A',
      'L',
      'HD',
      'LV',
      'Total Days',
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });

    const shortMap: Record<AttendanceStatus, string> = {
      Present: 'P',
      Absent: 'A',
      Late: 'L',
      'Half Day': 'HD',
      Leave: 'LV',
    };

    for (const r of matrix.rows) {
      const row = ws.addRow([
        `${r.name} (${r.workerId})`,
        ...matrix.days.map((d) => (r.byDate[d.date] ? shortMap[r.byDate[d.date]] : '')),
        r.present,
        r.absent,
        r.late,
        r.halfDay,
        r.leave,
        r.totalDays,
      ]);
      row.alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
      row.getCell(1).font = { bold: true };
      matrix.days.forEach((d, idx) => {
        const st = r.byDate[d.date];
        const cell = row.getCell(idx + 2);
        if (st && STATUS_STYLES[st]) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STATUS_STYLES[st].fill } };
          cell.font = { bold: true, color: { argb: STATUS_STYLES[st].font } };
        }
      });
    }

    ws.getColumn(1).width = 26;
    for (let i = 2; i <= matrix.days.length + 1; i++) ws.getColumn(i).width = 6;
    for (let i = matrix.days.length + 2; i <= matrix.days.length + 7; i++) ws.getColumn(i).width = 10;

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    triggerDownload(blob, `vinayaga-attendance-register-${matrix.month}.xlsx`);
  },

  // Procurements (மட்ட கொழுமுதல் / Husk Purchase)
  getProcurements: async () => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ procurements: ProcurementRecord[] }>('/api/procurements');
    }
    const sorted = [...getAllProcurementsLocal()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { procurements: sorted };
  },

  addProcurement: async (payload: Partial<ProcurementRecord>) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ procurement: ProcurementRecord }>('/api/procurements', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      autoSyncIfEnabled();
      return res;
    }
    const list = getAllProcurementsLocal();
    const supplierName = String(payload.supplierName || '').trim();
    if (!supplierName) throw new Error('Supplier name is required.');
    const maxNum = list.reduce((acc, r) => {
      const m = String(r.id).match(/^HSK(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const quantity = Number(payload.quantity) || 0;
    const totalAmount = Math.max(
      0,
      Math.round(
        (payload.totalAmount !== undefined && Number(payload.totalAmount) > 0
          ? Number(payload.totalAmount)
          : Number(payload.rate) || 0) * 100
      ) / 100
    );
    const rate = 0;
    const paidAmount = Math.max(0, Number(payload.paidAmount) || 0);
    const balanceAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const rec: ProcurementRecord = {
      id: `HSK${String(maxNum + 1).padStart(3, '0')}`,
      date: payload.date || getTodayISO(),
      supplierName,
      supplierPhone: String(payload.supplierPhone || '').trim(),
      place: String(payload.place || '').trim(),
      quantity,
      unit: String(payload.unit || 'Tons').trim(),
      rate,
      totalAmount,
      paidAmount,
      balanceAmount,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.procurements, list);
    autoSyncIfEnabled();
    return { procurement: rec };
  },

  updateProcurementPayment: async (id: string, paidAmount: number) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ procurement: ProcurementRecord }>(
        `/api/procurements?id=${encodeURIComponent(id)}`,
        { method: 'PUT', body: JSON.stringify({ paidAmount }) }
      );
      autoSyncIfEnabled();
      return res;
    }
    const list = getAllProcurementsLocal();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Record not found.');
    const cur = list[idx];
    const paid = Math.max(0, Number(paidAmount) || 0);
    const updated = {
      ...cur,
      paidAmount: paid,
      balanceAmount: Math.max(0, Math.round((cur.totalAmount - paid) * 100) / 100),
    };
    list[idx] = updated;
    writeJSON(KEYS.procurements, list);
    autoSyncIfEnabled();
    return { procurement: updated };
  },

  deleteProcurement: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/procurements?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = getAllProcurementsLocal().filter((r) => r.id !== id);
    writeJSON(KEYS.procurements, list);
    return { ok: true };
  },

  // Vehicle Logs (வண்டி டீசல் & வண்டி சர்வீசஸ்)
  getVehicleLogs: async () => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ logs: VehicleLogRecord[] }>('/api/vehicles');
    }
    const sorted = [...getAllVehiclesLocal()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { logs: sorted };
  },

  addVehicleLog: async (payload: Partial<VehicleLogRecord>) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ log: VehicleLogRecord }>('/api/vehicles', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      autoSyncIfEnabled();
      return res;
    }
    const list = getAllVehiclesLocal();
    const vehicleNo = String(payload.vehicleNo || '').trim();
    if (!vehicleNo) throw new Error('Vehicle number is required.');
    const maxNum = list.reduce((acc, r) => {
      const m = String(r.id).match(/^VEH(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const totalAmount = Math.max(0, Number(payload.totalAmount) || 0);
    const paidAmount = Math.max(0, Number(payload.paidAmount ?? totalAmount) || 0);
    const balanceAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const rec: VehicleLogRecord = {
      id: `VEH${String(maxNum + 1).padStart(3, '0')}`,
      date: payload.date || getTodayISO(),
      category: (payload.category === 'service' ? 'service' : 'diesel') as VehicleCategory,
      vehicleNo,
      liters: Number(payload.liters) || 0,
      serviceType: String(payload.serviceType || '').trim(),
      workshopOrBunk: String(payload.workshopOrBunk || '').trim(),
      totalAmount,
      paidAmount,
      balanceAmount,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.vehicles, list);
    autoSyncIfEnabled();
    return { log: rec };
  },

  updateVehiclePayment: async (id: string, paidAmount: number) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ log: VehicleLogRecord }>(
        `/api/vehicles?id=${encodeURIComponent(id)}`,
        { method: 'PUT', body: JSON.stringify({ paidAmount }) }
      );
      autoSyncIfEnabled();
      return res;
    }
    const list = getAllVehiclesLocal();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Record not found.');
    const cur = list[idx];
    const paid = Math.max(0, Number(paidAmount) || 0);
    const updated = {
      ...cur,
      paidAmount: paid,
      balanceAmount: Math.max(0, Math.round((cur.totalAmount - paid) * 100) / 100),
    };
    list[idx] = updated;
    writeJSON(KEYS.vehicles, list);
    autoSyncIfEnabled();
    return { log: updated };
  },

  deleteVehicleLog: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/vehicles?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = getAllVehiclesLocal().filter((r) => r.id !== id);
    writeJSON(KEYS.vehicles, list);
    return { ok: true };
  },

  // Exports (Peat Cake, Panji Kattu, Coir)
  getExports: async () => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ exports: ExportRecord[] }>('/api/exports');
    }
    const sorted = [...getAllExportsLocal()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { exports: sorted };
  },

  addExport: async (payload: Partial<ExportRecord>) => {
    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ exportRecord: ExportRecord }>('/api/exports', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      autoSyncIfEnabled();
      return res;
    }
    const list = getAllExportsLocal();
    const buyerName = String(payload.buyerName || '').trim();
    if (!buyerName) throw new Error('Buyer / Party name is required.');
    const maxNum = list.reduce((acc, r) => {
      const m = String(r.id).match(/^EXP(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const quantity = Number(payload.quantity) || 0;
    const totalAmount = Math.max(
      0,
      Math.round(
        (payload.totalAmount !== undefined && Number(payload.totalAmount) > 0
          ? Number(payload.totalAmount)
          : Number(payload.rate) || 0) * 100
      ) / 100
    );
    const rate = 0;
    const paidAmount = Math.max(0, Number(payload.paidAmount) || 0);
    const balanceAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
    const rec: ExportRecord = {
      id: `EXP${String(maxNum + 1).padStart(3, '0')}`,
      date: payload.date || getTodayISO(),
      exportType: (payload.exportType || 'coir') as ExportType,
      buyerName,
      buyerPhone: String(payload.buyerPhone || '').trim(),
      quantity,
      unit: String(payload.unit || 'Tons').trim(),
      rate,
      totalAmount,
      paidAmount,
      balanceAmount,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.exports, list);
    autoSyncIfEnabled();
    return { exportRecord: rec };
  },

  updateExportPayment: async (id: string, paidAmount: number) => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ exportRecord: ExportRecord }>(
        `/api/exports?id=${encodeURIComponent(id)}`,
        { method: 'PUT', body: JSON.stringify({ paidAmount }) }
      );
    }
    const list = getAllExportsLocal();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Record not found.');
    const cur = list[idx];
    const paid = Math.max(0, Number(paidAmount) || 0);
    const updated = {
      ...cur,
      paidAmount: paid,
      balanceAmount: Math.max(0, Math.round((cur.totalAmount - paid) * 100) / 100),
    };
    list[idx] = updated;
    writeJSON(KEYS.exports, list);
    return { exportRecord: updated };
  },

  deleteExport: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/exports?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = getAllExportsLocal().filter((r) => r.id !== id);
    writeJSON(KEYS.exports, list);
    return { ok: true };
  },

  // GST Invoices
  getInvoices: async () => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ invoices: GstInvoice[] }>('/api/invoices');
    }
    const sorted = [...getAllInvoicesLocal()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { invoices: sorted };
  },

  addInvoice: async (payload: Partial<GstInvoice>) => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ invoice: GstInvoice }>('/api/invoices', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const list = getAllInvoicesLocal();
    const buyerName = String(payload.buyerName || '').trim();
    if (!buyerName) throw new Error('Buyer name is required.');
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (items.length === 0) throw new Error('At least one line item is required.');
    const maxNum = list.reduce((acc, r) => {
      const m = String(r.id).match(/^INV(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `INV${String(maxNum + 1).padStart(3, '0')}`;
    const invoiceNo =
      String(payload.invoiceNo || '').trim() ||
      `VCP-${new Date().getFullYear()}-${String(maxNum + 1).padStart(3, '0')}`;
    const subtotal =
      Math.round(items.reduce((s, it) => s + (Number(it.amount) || 0), 0) * 100) / 100;
    const gstRate = Number(payload.gstRate) || 0;
    const taxAmount = Math.round(subtotal * (gstRate / 100) * 100) / 100;
    const grandTotal = Math.round((subtotal + taxAmount) * 100) / 100;
    const rec: GstInvoice = {
      id,
      invoiceNo,
      date: payload.date || getTodayISO(),
      companyGstin: String(payload.companyGstin || '').trim(),
      companyAddress: String(payload.companyAddress || '').trim(),
      buyerName,
      buyerPhone: String(payload.buyerPhone || '').trim(),
      buyerAddress: String(payload.buyerAddress || '').trim(),
      buyerGstin: String(payload.buyerGstin || '').trim(),
      taxMode: payload.taxMode === 'igst' ? 'igst' : 'cgst_sgst',
      gstRate,
      items,
      subtotal,
      taxAmount,
      grandTotal,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.invoices, list);
    return { invoice: rec };
  },

  deleteInvoice: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/invoices?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = getAllInvoicesLocal().filter((r) => r.id !== id);
    writeJSON(KEYS.invoices, list);
    return { ok: true };
  },

  // Daily Expenses
  getExpenses: async (): Promise<{ expenses: DailyExpenseRecord[] }> => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ expenses: DailyExpenseRecord[] }>('/api/expenses');
    }
    const list = readJSON<DailyExpenseRecord[]>(KEYS.expenses, []);
    list.sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
    return { expenses: list };
  },

  addExpense: async (payload: {
    date: string;
    category: string;
    description: string;
    amount: number;
    paidTo: string;
    paymentStatus?: 'Paid' | 'Pending';
    notes: string;
  }): Promise<{ expense: DailyExpenseRecord }> => {
    const paymentStatus: 'Paid' | 'Pending' =
      payload.paymentStatus === 'Pending' ? 'Pending' : 'Paid';
    if (await isRemoteDbActive()) {
      return apiFetch<{ expense: DailyExpenseRecord }>('/api/expenses', {
        method: 'POST',
        body: JSON.stringify({ ...payload, paymentStatus }),
      });
    }
    const amount = Number(payload.amount);
    if (!amount || amount <= 0) throw new Error('Amount must be greater than 0.');
    const list = readJSON<DailyExpenseRecord[]>(KEYS.expenses, []);
    const maxNum = list.reduce((acc, a) => {
      const m = String(a.id).match(/^EXP(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const rec: DailyExpenseRecord = {
      id: `EXP${String(maxNum + 1).padStart(4, '0')}`,
      date: payload.date || getTodayISO(),
      category: String(payload.category || 'Other').trim() || 'Other',
      description: String(payload.description || '').trim(),
      amount,
      paidTo: String(payload.paidTo || '').trim(),
      paymentStatus,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.expenses, list);
    return { expense: rec };
  },

  updateExpenseStatus: async (id: string, paymentStatus: 'Paid' | 'Pending') => {
    if (await isRemoteDbActive()) {
      await apiFetch('/api/expenses', {
        method: 'PATCH',
        body: JSON.stringify({ id, paymentStatus }),
      });
      return { ok: true };
    }
    const list = readJSON<DailyExpenseRecord[]>(KEYS.expenses, []).map((r) =>
      r.id === id ? { ...r, paymentStatus } : r
    );
    writeJSON(KEYS.expenses, list);
    return { ok: true };
  },

  deleteExpense: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = readJSON<DailyExpenseRecord[]>(KEYS.expenses, []).filter((r) => r.id !== id);
    writeJSON(KEYS.expenses, list);
    return { ok: true };
  },

  // Daily Stock Logs (Coco Peat Cake & Coir)
  getStocks: async (): Promise<{ stocks: StockLogRecord[] }> => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ stocks: StockLogRecord[] }>('/api/stocks');
    }
    const list = readJSON<StockLogRecord[]>(KEYS.stocks, []);
    list.sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
    return { stocks: list };
  },

  addStockLog: async (payload: {
    date: string;
    item: StockItem;
    movement: StockMovement;
    quantity: number;
    unit: string;
    partyOrSource: string;
    notes: string;
  }): Promise<{ stock: StockLogRecord }> => {
    if (await isRemoteDbActive()) {
      return apiFetch<{ stock: StockLogRecord }>('/api/stocks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const qty = Number(payload.quantity);
    if (!qty || qty <= 0) throw new Error('Quantity must be greater than 0.');
    const list = readJSON<StockLogRecord[]>(KEYS.stocks, []);
    const maxNum = list.reduce((acc, a) => {
      const m = String(a.id).match(/^STK(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const validItem: StockItem =
      payload.item === 'coir_bundle'
        ? 'coir_bundle'
        : payload.item === 'coir'
        ? 'coir'
        : 'peat_cake';
    const defaultUnit =
      validItem === 'peat_cake'
        ? 'Blocks'
        : validItem === 'coir_bundle'
        ? 'Bundles'
        : 'Kg';
    const rec: StockLogRecord = {
      id: `STK${String(maxNum + 1).padStart(4, '0')}`,
      date: payload.date || getTodayISO(),
      item: validItem,
      movement: payload.movement === 'out' ? 'out' : 'in',
      quantity: qty,
      unit: String(payload.unit || defaultUnit).trim() || defaultUnit,
      partyOrSource: String(payload.partyOrSource || '').trim(),
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    list.push(rec);
    writeJSON(KEYS.stocks, list);
    return { stock: rec };
  },

  deleteStockLog: async (id: string) => {
    if (await isRemoteDbActive()) {
      await apiFetch(`/api/stocks?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      return { ok: true };
    }
    const list = readJSON<StockLogRecord[]>(KEYS.stocks, []).filter((r) => r.id !== id);
    writeJSON(KEYS.stocks, list);
    return { ok: true };
  },

  // Settings & Google Sheets Sync
  getSettings: async () => ({ settings: getStoredSettings() }),

  saveSettings: async (payload: { googleSheetsUrl?: string; autoSync?: boolean }) => {
    const cur = getStoredSettings();
    const next: AppSettings = {
      ...cur,
      ...(payload.googleSheetsUrl !== undefined
        ? { googleSheetsUrl: payload.googleSheetsUrl.trim() }
        : {}),
      ...(payload.autoSync !== undefined ? { autoSync: payload.autoSync } : {}),
    };
    writeJSON(KEYS.settings, next);
    return { settings: next };
  },

  syncGoogleSheets: (month?: string) => postToGoogleSheets(month),

  downloadExcel: async () => {
    const blob = await generateExcelBlob();
    triggerDownload(blob, `vinayaga-coir-records-${getTodayISO()}.xlsx`);
  },

  importWorkersExcel: async (file: File) => {
    const buffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);

    const sheet = wb.getWorksheet('Workers') || wb.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      throw new Error('Excel file has no worker rows.');
    }

    const toStr = (val: ExcelJS.CellValue): string => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'object') {
        if ('text' in val && val.text !== undefined) return String(val.text).trim();
        if ('result' in val && val.result !== undefined) return String(val.result).trim();
        if (val instanceof Date) return val.toISOString().slice(0, 10);
      }
      return String(val).trim();
    };

    const headers: Array<{ col: number; key: string }> = [];
    sheet.getRow(1).eachCell((cell, colNumber) => {
      const key = toStr(cell.value).toLowerCase();
      if (key) headers.push({ col: colNumber, key });
    });

    const findCol = (patterns: string[]) =>
      headers.find((h) => patterns.some((p) => h.key.includes(p)))?.col;

    const idCol = findCol(['worker id', 'emp id', 'id']);
    const nameCol = findCol(['name', 'worker']);
    const roleCol = findCol(['role', 'designation', 'position', 'job']);
    const shiftCol = findCol(['shift']);
    const phoneCol = findCol(['phone', 'mobile', 'contact', 'number']);
    const wageCol = findCol(['wage', 'salary', 'pay', 'rate']);
    const statusCol = findCol(['status']);
    const joinedCol = findCol(['joined', 'join date', 'date']);

    const { workers } = await api.getWorkers();
    const existingIds = new Set(workers.map((w) => w.id.toLowerCase()));
    let maxNum = workers.reduce((acc, w) => {
      const m = String(w.id).match(/^W(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);

    const parsedWorkers: Worker[] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const name = nameCol ? toStr(row.getCell(nameCol).value) : toStr(row.getCell(1).value);
      if (!name) return;

      let id = idCol ? toStr(row.getCell(idCol).value) : '';
      if (!id) {
        maxNum++;
        id = `W${String(maxNum).padStart(3, '0')}`;
      }

      const rawWage = wageCol ? toStr(row.getCell(wageCol).value).replace(/[^\d.]/g, '') : '0';
      const statusRaw = statusCol ? toStr(row.getCell(statusCol).value).toLowerCase() : 'active';
      parsedWorkers.push({
        id,
        name,
        role: roleCol ? toStr(row.getCell(roleCol).value) : '',
        shift: shiftCol ? toStr(row.getCell(shiftCol).value) || 'General' : 'General',
        phone: phoneCol ? toStr(row.getCell(phoneCol).value) : '',
        dailyWage: Number(rawWage) || 0,
        status: statusRaw === 'inactive' ? 'Inactive' : 'Active',
        joinedDate: joinedCol ? toStr(row.getCell(joinedCol).value) || getTodayISO() : getTodayISO(),
      });
    });

    if (parsedWorkers.length === 0) {
      throw new Error('No valid worker rows found.');
    }

    if (await isRemoteDbActive()) {
      const res = await apiFetch<{ added: number; updated: number }>('/api/workers', {
        method: 'POST',
        body: JSON.stringify({ workers: parsedWorkers }),
      });
      return { ...res, total: workers.length + res.added };
    }

    let added = 0;
    let updated = 0;
    for (const w of parsedWorkers) {
      const existingIdx = workers.findIndex((x) => x.id.toLowerCase() === w.id.toLowerCase());
      if (existingIdx !== -1 && existingIds.has(w.id.toLowerCase())) {
        workers[existingIdx] = { ...workers[existingIdx], ...w };
        updated++;
      } else {
        workers.push(w);
        existingIds.add(w.id.toLowerCase());
        added++;
      }
    }
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { added, updated, total: workers.length };
  },

  exportBackupJson: () => {
    const payload = {
      app: COMPANY_NAME,
      owner: COMPANY_OWNER,
      exportedAt: new Date().toISOString(),
      workers: getAllWorkersLocal(),
      attendance: getAllAttendanceLocal(),
      advances: getAllAdvancesLocal(),
      procurements: getAllProcurementsLocal(),
      vehicles: getAllVehiclesLocal(),
      exports: getAllExportsLocal(),
      invoices: getAllInvoicesLocal(),
      expenses: readJSON<DailyExpenseRecord[]>(KEYS.expenses, []),
      stocks: readJSON<StockLogRecord[]>(KEYS.stocks, []),
      settings: getStoredSettings(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    triggerDownload(blob, `vinayaga-coir-backup-${getTodayISO()}.json`);
  },

  importBackupJson: async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!Array.isArray(data.workers) || !Array.isArray(data.attendance)) {
      throw new Error('Invalid backup file format.');
    }
    writeJSON(KEYS.workers, data.workers);
    writeJSON(KEYS.attendance, data.attendance);
    writeJSON(KEYS.advances, Array.isArray(data.advances) ? data.advances : []);
    writeJSON(KEYS.procurements, Array.isArray(data.procurements) ? data.procurements : []);
    writeJSON(KEYS.vehicles, Array.isArray(data.vehicles) ? data.vehicles : []);
    writeJSON(KEYS.exports, Array.isArray(data.exports) ? data.exports : []);
    writeJSON(KEYS.invoices, Array.isArray(data.invoices) ? data.invoices : []);
    writeJSON(KEYS.expenses, Array.isArray(data.expenses) ? data.expenses : []);
    writeJSON(KEYS.stocks, Array.isArray(data.stocks) ? data.stocks : []);
    if (data.settings && typeof data.settings === 'object') {
      writeJSON(KEYS.settings, { ...DEFAULT_SETTINGS, ...data.settings });
    }
    return {
      workersCount: data.workers.length,
      attendanceCount: data.attendance.length,
      advancesCount: Array.isArray(data.advances) ? data.advances.length : 0,
    };
  },
};
