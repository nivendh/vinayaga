import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  CalendarCheck,
  CheckCircle2,
  Download,
  FileText,
  Fuel,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Package,
  Receipt,
  Settings,
  Truck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { api, SESSION_IDLE_TIMEOUT_MS } from './api/client';
import {
  AdminInfo,
  AdvanceRecord,
  AppSettings,
  AttendanceEntry,
  DailyExpenseRecord,
  ExportRecord,
  GstInvoice,
  HealthInfo,
  MonthlySummaryResponse,
  ProcurementRecord,
  StockLogRecord,
  VehicleLogRecord,
  WeeklySummaryResponse,
  Worker,
} from './types';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { WorkersView } from './components/WorkersView';
import { AdvancesView } from './components/AdvancesView';
import { ProcurementView } from './components/ProcurementView';
import { VehicleView } from './components/VehicleView';
import { ExportsView } from './components/ExportsView';
import { ExpensesView } from './components/ExpensesView';
import { StockView } from './components/StockView';
import { GstBillingView } from './components/GstBillingView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { LoginView } from './components/LoginView';
import { OwnerReportModal } from './components/OwnerReportModal';

type Tab =
  | 'dashboard'
  | 'attendance'
  | 'workers'
  | 'advances'
  | 'procurements'
  | 'vehicles'
  | 'exports'
  | 'expenses'
  | 'stocks'
  | 'billing'
  | 'reports'
  | 'settings';

const DEFAULT_SETTINGS: AppSettings = {
  googleSheetsUrl:
    'https://script.google.com/macros/s/AKfycbx2FdgNfOMRQAbllY0EXzMRonIRFvOD-4af6rbg9_Ro8vjf_ATGQX_mSIX0xfzgxwUZkg/exec',
  autoSync: true,
  lastSyncAt: '',
  lastSyncStatus: '',
  lastSyncMessage: '',
};

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const today = getTodayISO();
  const [authChecking, setAuthChecking] = useState(true);
  const [admin, setAdmin] = useState<AdminInfo | null>(null);

  const [tab, setTab] = useState<Tab>('dashboard');
  const [moreOpen, setMoreOpen] = useState(false);
  const [ownerReportOpen, setOwnerReportOpen] = useState(false);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [procurements, setProcurements] = useState<ProcurementRecord[]>([]);
  const [vehicleLogs, setVehicleLogs] = useState<VehicleLogRecord[]>([]);
  const [exportsList, setExportsList] = useState<ExportRecord[]>([]);
  const [expenses, setExpenses] = useState<DailyExpenseRecord[]>([]);
  const [stocks, setStocks] = useState<StockLogRecord[]>([]);
  const [invoices, setInvoices] = useState<GstInvoice[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [attendanceDate, setAttendanceDate] = useState(today);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [todayEntries, setTodayEntries] = useState<AttendanceEntry[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [weekDate, setWeekDate] = useState(today);
  const [weeklySummary, setWeeklySummary] =
    useState<WeeklySummaryResponse | null>(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  const [reportMonth, setReportMonth] = useState(today.slice(0, 7));
  const [summary, setSummary] = useState<MonthlySummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
    } catch {
      setHealth(null);
    }
  }, []);

  const refreshWorkers = useCallback(async () => {
    try {
      const res = await api.getWorkers();
      setWorkers(res.workers);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load workers');
    }
  }, [showToast]);

  const refreshAdvances = useCallback(async () => {
    try {
      const res = await api.getAdvances();
      setAdvances(res.advances);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load advances');
    }
  }, [showToast]);

  const refreshProcurements = useCallback(async () => {
    try {
      const res = await api.getProcurements();
      setProcurements(res.procurements);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load husk purchases');
    }
  }, [showToast]);

  const refreshVehicleLogs = useCallback(async () => {
    try {
      const res = await api.getVehicleLogs();
      setVehicleLogs(res.logs);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load vehicle logs');
    }
  }, [showToast]);

  const refreshExports = useCallback(async () => {
    try {
      const res = await api.getExports();
      setExportsList(res.exports);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load exports');
    }
  }, [showToast]);

  const refreshExpenses = useCallback(async () => {
    try {
      const res = await api.getExpenses();
      setExpenses(res.expenses);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load expenses');
    }
  }, [showToast]);

  const refreshStocks = useCallback(async () => {
    try {
      const res = await api.getStocks();
      setStocks(res.stocks);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load stocks');
    }
  }, [showToast]);

  const refreshInvoices = useCallback(async () => {
    try {
      const res = await api.getInvoices();
      setInvoices(res.invoices);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load invoices');
    }
  }, [showToast]);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.getSettings();
      setSettings(res.settings);
    } catch {
      // ignore
    }
  }, []);

  const loadAttendance = useCallback(
    async (date: string) => {
      setLoadingAttendance(true);
      try {
        const res = await api.getAttendance(date);
        setEntries(res.entries);
        setDirty(false);
        if (date === today) {
          setTodayEntries(res.entries);
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load attendance'
        );
      } finally {
        setLoadingAttendance(false);
      }
    },
    [showToast, today]
  );

  const loadTodayEntries = useCallback(async () => {
    try {
      const res = await api.getAttendance(today);
      setTodayEntries(res.entries);
    } catch {
      // handled elsewhere
    }
  }, [today]);

  const loadWeeklySummary = useCallback(
    async (dateInsideWeek: string) => {
      setLoadingWeekly(true);
      try {
        const res = await api.getWeeklySummary(dateInsideWeek);
        setWeeklySummary(res);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load weekly salary'
        );
      } finally {
        setLoadingWeekly(false);
      }
    },
    [showToast]
  );

  const loadSummary = useCallback(
    async (month: string) => {
      setLoadingSummary(true);
      try {
        const res = await api.getSummary(month);
        setSummary(res);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load summary'
        );
      } finally {
        setLoadingSummary(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    api
      .getCurrentSession()
      .then((info) => setAdmin(info))
      .finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    if (!admin) return;
    refreshHealth();
    refreshWorkers();
    refreshAdvances();
    refreshProcurements();
    refreshVehicleLogs();
    refreshExports();
    refreshExpenses();
    refreshStocks();
    refreshInvoices();
    refreshSettings();
    loadAttendance(today);
    loadWeeklySummary(today);
    loadSummary(today.slice(0, 7));
  }, [
    admin,
    refreshHealth,
    refreshWorkers,
    refreshAdvances,
    refreshProcurements,
    refreshVehicleLogs,
    refreshExports,
    refreshExpenses,
    refreshStocks,
    refreshInvoices,
    refreshSettings,
    loadAttendance,
    loadWeeklySummary,
    loadSummary,
    today,
  ]);

  // Auto-logout after 15 minutes of inactivity
  useEffect(() => {
    if (!admin) return;
    let timerId: number;
    let lastTouch = 0;

    const resetTimer = () => {
      window.clearTimeout(timerId);
      const now = Date.now();
      if (now - lastTouch > 10000) {
        lastTouch = now;
        api.touchSession();
      }
      timerId = window.setTimeout(() => {
        api.logout();
        setAdmin(null);
        setTab('dashboard');
        showToast('error', 'Signed out after 15 minutes of inactivity.');
      }, SESSION_IDLE_TIMEOUT_MS);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
      'mousemove',
    ];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timerId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [admin, showToast]);

  const handleLogin = async (username: string, password: string) => {
    const info = await api.login(username, password);
    setAdmin(info);
    showToast('success', `Welcome back, ${info.username}`);
  };

  const handleLogout = () => {
    api.logout();
    setAdmin(null);
    setTab('dashboard');
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ) => {
    const info = await api.changePassword(currentPassword, newPassword);
    setAdmin(info);
    showToast('success', 'Admin password updated');
  };

  const handleDateChange = (newDate: string) => {
    setAttendanceDate(newDate);
    loadAttendance(newDate);
  };

  const handleUpdateEntry = (workerId: string, patch: Partial<AttendanceEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.workerId === workerId ? { ...e, ...patch } : e))
    );
    setDirty(true);
  };

  const handleMarkAllPresent = () => {
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        status: 'Present',
      }))
    );
    setDirty(true);
  };

  const handleSaveAttendance = async () => {
    const records = entries
      .filter((e) => e.status !== '')
      .map((e) => ({
        workerId: e.workerId,
        status: e.status,
        shift: e.shift,
        checkIn: e.checkIn,
        checkOut: e.checkOut,
        notes: e.notes,
      }));
    if (records.length === 0) {
      showToast('error', 'Mark at least one worker before saving.');
      return;
    }

    setSavingAttendance(true);
    try {
      const res = await api.saveAttendanceBulk(attendanceDate, records);
      setDirty(false);
      showToast(
        'success',
        `Saved ${res.savedCount} records for ${attendanceDate}`
      );
      await Promise.all([
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save attendance'
      );
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleAddWorker = async (payload: Partial<Worker>) => {
    await api.addWorker(payload);
    showToast('success', 'Worker added');
    await Promise.all([
      refreshWorkers(),
      loadAttendance(attendanceDate),
      loadTodayEntries(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleUpdateWorker = async (id: string, payload: Partial<Worker>) => {
    await api.updateWorker(id, payload);
    showToast('success', `Worker ${id} updated`);
    await Promise.all([
      refreshWorkers(),
      loadAttendance(attendanceDate),
      loadTodayEntries(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleImportWorkersExcel = async (file: File) => {
    try {
      const res = await api.importWorkersExcel(file);
      showToast(
        'success',
        `Imported ${res.added} new & updated ${res.updated} workers (${res.total} total)`
      );
      await Promise.all([
        refreshWorkers(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to import Excel file'
      );
    }
  };

  const handleDeleteWorker = async (id: string) => {
    try {
      await api.deleteWorker(id);
      showToast('success', `Worker ${id} removed`);
      await Promise.all([
        refreshWorkers(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete worker'
      );
    }
  };

  const handleAddAdvance = async (payload: {
    workerId: string;
    date: string;
    amount: number;
    notes: string;
  }) => {
    const res = await api.addAdvance(payload);
    showToast(
      'success',
      `Advance ₹${res.advance.amount} recorded for ${res.advance.workerName}`
    );
    await Promise.all([
      refreshAdvances(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleDeleteAdvance = async (id: string) => {
    try {
      await api.deleteAdvance(id);
      showToast('success', `Advance ${id} deleted`);
      await Promise.all([
        refreshAdvances(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete advance'
      );
    }
  };

  const handleWeekChange = (newDateInsideWeek: string) => {
    setWeekDate(newDateInsideWeek);
    loadWeeklySummary(newDateInsideWeek);
  };

  const handleMonthChange = (newMonth: string) => {
    setReportMonth(newMonth);
    loadSummary(newMonth);
  };

  const handleDownloadExcel = async () => {
    try {
      await api.downloadExcel();
      showToast('success', 'Excel spreadsheet exported!');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to download spreadsheet'
      );
    }
  };

  const handleExportBackup = () => {
    try {
      api.exportBackupJson();
      showToast('success', 'Backup JSON downloaded');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to export backup'
      );
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const res = await api.importBackupJson(file);
      showToast(
        'success',
        `Restored ${res.workersCount} workers, ${res.attendanceCount} attendance & ${res.advancesCount} advances`
      );
      await Promise.all([
        refreshWorkers(),
        refreshAdvances(),
        refreshSettings(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Invalid backup file'
      );
    }
  };

  const handleSaveSettings = async (payload: {
    googleSheetsUrl: string;
    autoSync: boolean;
  }) => {
    try {
      const res = await api.saveSettings(payload);
      setSettings(res.settings);
      showToast('success', 'Sync settings saved');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save settings'
      );
    }
  };

  const handleSyncNow = async () => {
    try {
      const res = await api.syncGoogleSheets(reportMonth);
      setSettings(res.settings);
      showToast(
        'success',
        `Synced ${res.workersCount} workers & ${res.attendanceCount} rows to Google Sheets`
      );
    } catch (err) {
      await refreshSettings();
      showToast(
        'error',
        err instanceof Error ? err.message : 'Google Sheets sync failed'
      );
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        Loading Vinayaga Coir Products...
      </div>
    );
  }

  if (!admin) {
    return <LoginView onLogin={handleLogin} />;
  }

  const navigate = (next: Tab) => {
    setTab(next);
    setMoreOpen(false);
  };

  const navGroups: Array<{
    title: string;
    items: Array<{ id: Tab; label: string; sub?: string; icon: typeof LayoutDashboard }>;
  }> = [
    {
      title: 'Attendance & Payroll',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'attendance', label: 'Mark Attendance', sub: 'வருகை பதிவு', icon: CalendarCheck },
        { id: 'workers', label: 'Workers', sub: 'தொழிலாளர்கள்', icon: Users },
        { id: 'advances', label: 'Advances', sub: 'முன்பணம்', icon: Wallet },
        { id: 'reports', label: 'Salary & P/L', sub: 'சம்பளம் / லாபம்', icon: BarChart3 },
      ],
    },
    {
      title: 'Business & Exports',
      items: [
        { id: 'procurements', label: 'Husk Purchase', sub: 'மட்ட கொழுமுதல்', icon: Package },
        { id: 'vehicles', label: 'Vehicle Expenses', sub: 'வண்டி டீசல்/சர்வீஸ்', icon: Fuel },
        { id: 'exports', label: 'Exports', sub: 'Peat / Panji / Coir', icon: Truck },
        { id: 'expenses', label: 'Daily Expenses', sub: 'தினசரி செலவுகள்', icon: Receipt },
        { id: 'stocks', label: 'Daily Stock', sub: 'Peat Cake / Coir', icon: Boxes },
        { id: 'billing', label: 'GST Billing', sub: 'Tax Invoices', icon: FileText },
      ],
    },
    {
      title: 'System',
      items: [
        { id: 'settings', label: 'Settings & Backup', icon: Settings },
      ],
    },
  ];

  const mobilePrimaryTabs: Array<{
    id: Tab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'attendance', label: 'Attend', icon: CalendarCheck },
    { id: 'workers', label: 'Workers', icon: Users },
    { id: 'reports', label: 'Salary', icon: BarChart3 },
  ];

  const moreMenuTabs: Array<{
    id: Tab;
    label: string;
    ta: string;
    icon: typeof LayoutDashboard;
    tone: string;
  }> = [
    { id: 'advances', label: 'Advances', ta: 'முன்பணம்', icon: Wallet, tone: 'bg-amber-50 text-amber-700' },
    { id: 'procurements', label: 'Husk Purchase', ta: 'மட்ட கொழுமுதல்', icon: Package, tone: 'bg-emerald-50 text-emerald-700' },
    { id: 'vehicles', label: 'Vehicle Logs', ta: 'வண்டி டீசல்/சர்வீஸ்', icon: Fuel, tone: 'bg-sky-50 text-sky-700' },
    { id: 'exports', label: 'Exports', ta: 'Peat · Panji · Coir', icon: Truck, tone: 'bg-teal-50 text-teal-700' },
    { id: 'expenses', label: 'Daily Expenses', ta: 'தினசரி செலவுகள்', icon: Receipt, tone: 'bg-rose-50 text-rose-700' },
    { id: 'stocks', label: 'Daily Stock', ta: 'Peat Cake · Coir', icon: Boxes, tone: 'bg-emerald-50 text-emerald-700' },
    { id: 'billing', label: 'GST Billing', ta: 'வரி பில் / PDF', icon: FileText, tone: 'bg-indigo-50 text-indigo-700' },
    { id: 'settings', label: 'Settings', ta: 'Sync & Backup', icon: Settings, tone: 'bg-slate-100 text-slate-700' },
  ];

  const isMoreTabActive = moreMenuTabs.some((m) => m.id === tab);

  return (
    <div className="min-h-screen text-slate-900 lg:flex">
      {/* Mobile Sticky Clean White Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200/90 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          onClick={() => navigate('dashboard')}
          className="flex min-w-0 items-center gap-2.5 text-left"
        >
          <img
            src="/logo.png"
            alt="Vinayaga Coir Products logo"
            className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-slate-900">
              Vinayaga Coir Products
            </p>
            <p className="truncate text-[11px] font-medium text-emerald-700">
              G Senthilkumar
            </p>
          </div>
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={handleDownloadExcel}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95"
            title="Export Excel"
            aria-label="Export Excel"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" />
            <span>Excel</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Desktop Crisp White Executive Sidebar */}
      <aside className="hidden border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <img
            src="/logo.png"
            alt="Vinayaga Coir Products logo"
            className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900">
              Vinayaga Coir
            </p>
            <p className="truncate text-[11px] font-semibold text-emerald-700">
              Fibers · Ropes · Peat
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-all ${
                        active
                          ? 'bg-emerald-700 text-white shadow-sm shadow-emerald-900/15'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition ${
                          active ? 'text-emerald-100' : 'text-slate-400 group-hover:text-emerald-700'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate leading-tight">{item.label}</div>
                        {item.sub && (
                          <div
                            className={`truncate text-[10px] font-medium ${
                              active ? 'text-emerald-100/90' : 'text-slate-400'
                            }`}
                          >
                            {item.sub}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/70 p-3.5">
          <button
            onClick={handleDownloadExcel}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </button>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src="/owner.jpg"
                alt="G Senthilkumar"
                className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-slate-200"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">
                  G Senthilkumar
                </p>
                <p className="truncate text-[10px] font-medium text-slate-500">
                  Owner · {admin.username}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 lg:p-8 lg:pb-10">
        <div key={tab} className="mx-auto max-w-6xl animate-fade-up">
          {tab === 'dashboard' && (
            <DashboardView
              today={today}
              entries={todayEntries}
              totalWorkers={workers.length}
              health={health}
              onGoToAttendance={() => navigate('attendance')}
              onGoToWorkers={() => navigate('workers')}
              onGoToAdvances={() => navigate('advances')}
              onGoToProcurements={() => navigate('procurements')}
              onGoToVehicles={() => navigate('vehicles')}
              onGoToExports={() => navigate('exports')}
              onGoToExpenses={() => navigate('expenses')}
              onGoToStocks={() => navigate('stocks')}
              onGoToBilling={() => navigate('billing')}
              onGoToReports={() => navigate('reports')}
              onDownloadExcel={handleDownloadExcel}
              onOpenOwnerReport={() => setOwnerReportOpen(true)}
            />
          )}
          {tab === 'attendance' && (
            <AttendanceView
              date={attendanceDate}
              entries={entries}
              loading={loadingAttendance}
              saving={savingAttendance}
              dirty={dirty}
              today={today}
              onDateChange={handleDateChange}
              onUpdateEntry={handleUpdateEntry}
              onMarkAllPresent={handleMarkAllPresent}
              onSave={handleSaveAttendance}
            />
          )}
          {tab === 'workers' && (
            <WorkersView
              workers={workers}
              onAdd={handleAddWorker}
              onUpdate={handleUpdateWorker}
              onDelete={handleDeleteWorker}
              onImportExcel={handleImportWorkersExcel}
            />
          )}
          {tab === 'advances' && (
            <AdvancesView
              today={today}
              workers={workers}
              advances={advances}
              onAdd={handleAddAdvance}
              onDelete={handleDeleteAdvance}
            />
          )}
          {tab === 'procurements' && (
            <ProcurementView
              today={today}
              procurements={procurements}
              onAdd={async (payload) => {
                await api.addProcurement(payload);
                showToast('success', 'Husk purchase saved');
                await refreshProcurements();
              }}
              onMarkPaid={async (id, totalAmount) => {
                await api.updateProcurementPayment(id, totalAmount);
                showToast('success', 'Marked as fully paid');
                await refreshProcurements();
              }}
              onDelete={async (id) => {
                await api.deleteProcurement(id);
                showToast('success', 'Purchase record deleted');
                await refreshProcurements();
              }}
            />
          )}
          {tab === 'vehicles' && (
            <VehicleView
              today={today}
              logs={vehicleLogs}
              onAdd={async (payload) => {
                await api.addVehicleLog(payload);
                showToast('success', 'Vehicle log saved');
                await refreshVehicleLogs();
              }}
              onMarkPaid={async (id, totalAmount) => {
                await api.updateVehiclePayment(id, totalAmount);
                showToast('success', 'Marked as fully paid');
                await refreshVehicleLogs();
              }}
              onDelete={async (id) => {
                await api.deleteVehicleLog(id);
                showToast('success', 'Vehicle record deleted');
                await refreshVehicleLogs();
              }}
            />
          )}
          {tab === 'exports' && (
            <ExportsView
              today={today}
              exportsList={exportsList}
              onAdd={async (payload) => {
                await api.addExport(payload);
                showToast('success', 'Export record saved');
                await refreshExports();
              }}
              onMarkPaid={async (id, totalAmount) => {
                await api.updateExportPayment(id, totalAmount);
                showToast('success', 'Marked as fully received');
                await refreshExports();
              }}
              onDelete={async (id) => {
                await api.deleteExport(id);
                showToast('success', 'Export record deleted');
                await refreshExports();
              }}
            />
          )}
          {tab === 'expenses' && (
            <ExpensesView
              today={today}
              workers={workers}
              expenses={expenses}
              onAdd={async (payload) => {
                const { workerId, ...expensePayload } = payload;
                const res = await api.addExpense(expensePayload);
                // Auto-deduct from worker's Weekly (Sun–Sat) & Monthly salary when Daily Salary is linked to a worker
                if (
                  expensePayload.category === 'Daily Salary' &&
                  workerId &&
                  expensePayload.paymentStatus === 'Paid'
                ) {
                  await api.addAdvance({
                    workerId,
                    date: expensePayload.date,
                    amount: expensePayload.amount,
                    notes: `[Daily Salary · ${res.expense.id}] ${expensePayload.description || 'Daily salary paid'}`,
                  });
                  await Promise.all([
                    refreshExpenses(),
                    refreshAdvances(),
                    loadWeeklySummary(weekDate),
                    loadSummary(reportMonth),
                  ]);
                  showToast(
                    'success',
                    `Daily salary ₹${expensePayload.amount} saved & deducted from ${expensePayload.paidTo}'s salary`
                  );
                  return;
                }
                showToast(
                  'success',
                  expensePayload.paymentStatus === 'Pending'
                    ? 'Pending bill saved (Unpaid / கடன்)'
                    : 'Daily expense saved'
                );
                await refreshExpenses();
              }}
              onUpdateStatus={async (id, paymentStatus) => {
                await api.updateExpenseStatus(id, paymentStatus);
                showToast('success', 'Marked as Paid');
                await refreshExpenses();
              }}
              onDelete={async (id) => {
                await api.deleteExpense(id);
                showToast('success', 'Expense deleted');
                await refreshExpenses();
              }}
            />
          )}
          {tab === 'stocks' && (
            <StockView
              today={today}
              stocks={stocks}
              onAdd={async (payload) => {
                await api.addStockLog(payload);
                showToast('success', 'Stock entry saved');
                await refreshStocks();
              }}
              onDelete={async (id) => {
                await api.deleteStockLog(id);
                showToast('success', 'Stock entry deleted');
                await refreshStocks();
              }}
            />
          )}
          {tab === 'billing' && (
            <GstBillingView
              today={today}
              invoices={invoices}
              onAdd={async (payload) => {
                const res = await api.addInvoice(payload);
                showToast('success', `Invoice ${res.invoice.invoiceNo} saved`);
                await refreshInvoices();
                return res.invoice;
              }}
              onDelete={async (id) => {
                await api.deleteInvoice(id);
                showToast('success', 'Invoice deleted');
                await refreshInvoices();
              }}
            />
          )}
          {tab === 'reports' && (
            <ReportsView
              today={today}
              weekDate={weekDate}
              weekly={weeklySummary}
              loadingWeekly={loadingWeekly}
              month={reportMonth}
              summary={summary}
              loadingMonthly={loadingSummary}
              procurements={procurements}
              vehicleLogs={vehicleLogs}
              exportsList={exportsList}
              onWeekChange={handleWeekChange}
              onMonthChange={handleMonthChange}
              onMarkSalaryPaid={async (worker, weekStart, weekEnd, amountPaid, payDate) => {
                const payable = Math.max(0, worker.netPay);
                const thisWeekPart = Math.min(payable, amountPaid);
                const extraAdvance = Math.max(
                  0,
                  Math.round((amountPaid - payable) * 100) / 100
                );

                // Compute next Sunday (weekEnd + 1 day) for any extra advance rollover
                const [ey, em, ed] = weekEnd.split('-').map(Number);
                const nextDt = new Date(ey, em - 1, ed + 1);
                const nextSunday = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, '0')}-${String(nextDt.getDate()).padStart(2, '0')}`;

                // 1) Record deduction for this week (makes balance 0 when paid >= payable)
                if (thisWeekPart > 0) {
                  await api.addAdvance({
                    workerId: worker.workerId,
                    date: weekEnd,
                    amount: thisWeekPart,
                    notes: `[Weekly Salary Paid · ${weekStart} to ${weekEnd}]`,
                  });
                }

                // 2) Record any extra payment as Advance for next week (Sun–Sat)
                if (extraAdvance > 0) {
                  await api.addAdvance({
                    workerId: worker.workerId,
                    date: nextSunday,
                    amount: extraAdvance,
                    notes: `[Extra Paid as Advance from ${weekStart}–${weekEnd}]`,
                  });
                }

                // 3) Automatically add the full amount paid into Daily Expenses
                await api.addExpense({
                  date: payDate,
                  category: 'Daily Salary',
                  description:
                    extraAdvance > 0
                      ? `Salary ₹${thisWeekPart} + Advance ₹${extraAdvance} (${weekStart} to ${weekEnd})`
                      : `Weekly salary paid (${weekStart} to ${weekEnd})`,
                  amount: amountPaid,
                  paidTo: worker.name,
                  paymentStatus: 'Paid',
                  notes: `Auto-added from Weekly Salary Pay`,
                });

                showToast(
                  'success',
                  extraAdvance > 0
                    ? `Paid ₹${amountPaid.toLocaleString('en-IN')} to ${worker.name}: Balance ₹0, Extra ₹${extraAdvance.toLocaleString('en-IN')} added as Advance & Expense saved`
                    : `Paid ₹${amountPaid.toLocaleString('en-IN')} to ${worker.name} & added to Daily Expenses`
                );
                await Promise.all([
                  refreshAdvances(),
                  refreshExpenses(),
                  loadWeeklySummary(weekDate),
                  loadSummary(reportMonth),
                ]);
              }}
              onDownloadExcel={handleDownloadExcel}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              admin={admin}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onSyncNow={handleSyncNow}
              onDownloadExcel={handleDownloadExcel}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onChangePassword={handleChangePassword}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200/90 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
      >
        {mobilePrimaryTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id && !moreOpen;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition active:scale-95 ${
                active ? 'text-emerald-800' : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active ? 'bg-emerald-100 text-emerald-800' : ''
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition active:scale-95 ${
            moreOpen || isMoreTabActive ? 'text-emerald-800' : 'text-slate-500'
          }`}
        >
          <span
            className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
              moreOpen || isMoreTabActive ? 'bg-emerald-100 text-emerald-800' : ''
            }`}
          >
            <LayoutGrid className="h-[19px] w-[19px]" />
          </span>
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Collapsible "More" Drawer Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/40 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="pb-safe w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">More Menu</h2>
                <p className="text-xs text-slate-500">
                  All business tools · அனைத்து பிரிவுகள்
                </p>
              </div>
              <button
                onClick={() => setMoreOpen(false)}
                className="rounded-xl bg-slate-100 p-2 text-slate-600 transition active:scale-95"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreMenuTabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600/20'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {item.label}
                      </p>
                      <p className="truncate text-[11px] font-medium text-slate-500">
                        {item.ta}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setOwnerReportOpen(true);
                }}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4" />
                Send Daily Report to Owner
              </button>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  handleDownloadExcel();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.98]"
              >
                <Download className="h-4 w-4" />
                Export Excel
              </button>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  handleLogout();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-rose-600 active:scale-[0.98]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner Daily WhatsApp Report Modal */}
      <OwnerReportModal
        open={ownerReportOpen}
        today={today}
        entries={todayEntries}
        expenses={expenses}
        advances={advances}
        vehicleLogs={vehicleLogs}
        stocks={stocks}
        weeklySummary={weeklySummary}
        onClose={() => setOwnerReportOpen(false)}
        onDownloadExcel={handleDownloadExcel}
        onNotify={showToast}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium shadow-xl animate-fade-up lg:bottom-5 lg:left-auto lg:right-5 lg:max-w-md">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <span className="text-slate-900">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
