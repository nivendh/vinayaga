export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Leave';

export interface AdminInfo {
  username: string;
  isDefaultPassword: boolean;
  updatedAt: string;
}

export interface AppSettings {
  googleSheetsUrl: string;
  autoSync: boolean;
  lastSyncAt: string;
  lastSyncStatus: '' | 'success' | 'error';
  lastSyncMessage: string;
}

export interface Worker {
  id: string;
  name: string;
  role: string;
  shift: string;
  phone: string;
  dailyWage: number;
  status: 'Active' | 'Inactive';
  joinedDate: string;
}

export interface AdvanceRecord {
  id: string;
  date: string;
  workerId: string;
  workerName: string;
  amount: number;
  notes: string;
  createdAt: string;
}

export interface ProcurementRecord {
  id: string;
  date: string;
  supplierName: string;
  supplierPhone: string;
  place: string;
  quantity: number;
  unit: string;
  rate: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  notes: string;
  createdAt: string;
}

export type VehicleCategory = 'diesel' | 'service';

export interface VehicleLogRecord {
  id: string;
  date: string;
  category: VehicleCategory;
  vehicleNo: string;
  liters: number;
  serviceType: string;
  workshopOrBunk: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  notes: string;
  createdAt: string;
}

export type ExportType = 'peat_cake' | 'panji_kattu' | 'coir';

export type ExpenseCategory =
  | 'EB / Electricity'
  | 'Tea & Snacks'
  | 'Wages / Coolie'
  | 'Daily Salary'
  | 'Transport'
  | 'Machine Repair'
  | 'Other';

export interface DailyExpenseRecord {
  id: string;
  date: string;
  category: ExpenseCategory | string;
  description: string;
  amount: number;
  paidTo: string;
  paymentStatus?: 'Paid' | 'Pending';
  notes: string;
  createdAt: string;
}

export type StockItem = 'peat_cake' | 'coir' | 'coir_bundle';
export type StockMovement = 'in' | 'out';

export interface StockLogRecord {
  id: string;
  date: string;
  item: StockItem;
  movement: StockMovement;
  quantity: number;
  unit: string;
  partyOrSource: string;
  notes: string;
  createdAt: string;
}

export interface ExportRecord {
  id: string;
  date: string;
  exportType: ExportType;
  buyerName: string;
  buyerPhone: string;
  quantity: number;
  unit: string;
  rate: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  notes: string;
  createdAt: string;
}

export interface GstInvoiceItem {
  description: string;
  hsn: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface GstInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  companyGstin: string;
  companyAddress: string;
  buyerName: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerGstin: string;
  taxMode: 'cgst_sgst' | 'igst';
  gstRate: number;
  items: GstInvoiceItem[];
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  notes: string;
  createdAt: string;
}

export interface AttendanceEntry {
  workerId: string;
  workerName: string;
  role: string;
  shift: string;
  dailyWage: number;
  date: string;
  status: AttendanceStatus | '';
  checkIn: string;
  checkOut: string;
  hours: number;
  overtime: number;
  notes: string;
  updatedAt: string;
  isSaved: boolean;
}

export interface WeekDayInfo {
  date: string;
  label: string;
}

export interface WeeklyWorkerDay {
  date: string;
  label: string;
  status: AttendanceStatus | '';
  hours: number;
}

export interface WeeklyWorkerSummary {
  workerId: string;
  name: string;
  role: string;
  shift: string;
  status: 'Active' | 'Inactive';
  dailyWage: number;
  days: WeeklyWorkerDay[];
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  totalMarked: number;
  attendanceRate: number;
  totalHours: number;
  overtime: number;
  weeklyPay: number;
  advance: number;
  netPay: number;
}

export interface WeeklySummaryResponse {
  weekStart: string;
  weekEnd: string;
  days: WeekDayInfo[];
  daysRecorded: number;
  totals: {
    present: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    totalHours: number;
    overtime: number;
    weeklyPay: number;
    advance: number;
    netPay: number;
  };
  workers: WeeklyWorkerSummary[];
}

export interface WorkerSummary {
  workerId: string;
  name: string;
  role: string;
  shift: string;
  status: 'Active' | 'Inactive';
  dailyWage: number;
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  totalMarked: number;
  attendanceRate: number;
  totalHours: number;
  overtime: number;
  estimatedPay: number;
  advance: number;
  netPay: number;
}

export interface DailySummary {
  date: string;
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  total: number;
}

export interface MonthlySummaryResponse {
  month: string;
  daysRecorded: number;
  totals: {
    present: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    totalHours: number;
    overtime: number;
    estimatedPay: number;
    advance: number;
    netPay: number;
  };
  workers: WorkerSummary[];
  daily: DailySummary[];
}

export interface MonthlyMatrixDay {
  day: number;
  date: string;
  weekday: string;
  isSunday: boolean;
}

export interface MonthlyMatrixRow {
  workerId: string;
  name: string;
  role: string;
  status: 'Active' | 'Inactive';
  byDate: Record<string, AttendanceStatus>;
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  totalDays: number;
}

export interface MonthlyMatrixResponse {
  month: string;
  days: MonthlyMatrixDay[];
  rows: MonthlyMatrixRow[];
}

export interface HealthInfo {
  ok: boolean;
  dbConnected?: boolean;
  mode?: 'tidb' | 'localStorage';
  companyName?: string;
  ownerName?: string;
  spreadsheetPath: string;
  fileSizeBytes: number;
  lastModified: string;
}
