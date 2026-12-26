import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Download,
  FileText,
  Fuel,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Truck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { api, SESSION_IDLE_TIMEOUT_MS } from './api/client';
import {
  AdminInfo,
  AdvanceRecord,
  AppSettings,
  AttendanceEntry,
  ExportRecord,
  GstInvoice,
  HealthInfo,
  MonthlySummaryResponse,
  ProcurementRecord,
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
import { GstBillingView } from './components/GstBillingView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { LoginView } from './components/LoginView';

type Tab =
  | 'dashboard'
  | 'attendance'
  | 'workers'
  | 'advances'
  | 'procurements'
  | 'vehicles'
  | 'exports'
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
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [procurements, setProcurements] = useState<ProcurementRecord[]>([]);
  const [vehicleLogs, setVehicleLogs] = useState<VehicleLogRecord[]>([]);
  const [exportsList, setExportsList] = useState<ExportRecord[]>([]);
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
        checkIn: e.checkIn || '09:00',
        checkOut: e.checkOut || '17:00',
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
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-sm text-slate-300">
        Loading Vinayaga Coir Products...
      </div>
    );
  }

  if (!admin) {
    return <LoginView onLogin={handleLogin} />;
  }

  const navItems: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck },
    { id: 'workers', label: 'Workers', icon: Users },
    { id: 'advances', label: 'Advances', icon: Wallet },
    { id: 'procurements', label: 'மட்ட கொழுமுதல்', icon: Package },
    { id: 'vehicles', label: 'வண்டி Diesel/Service', icon: Fuel },
    { id: 'exports', label: 'Exports (Peat/Coir)', icon: Truck },
    { id: 'billing', label: 'GST Billing', icon: FileText },
    { id: 'reports', label: 'Salary & P/L', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const mobileNavItems: Array<{
    id: Tab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'attendance', label: 'Attend', icon: CalendarCheck },
    { id: 'procurements', label: 'மட்ட', icon: Package },
    { id: 'vehicles', label: 'வண்டி', icon: Fuel },
    { id: 'exports', label: 'Exports', icon: Truck },
  ];

  return (
    <div className="min-h-screen bg-cream-100 text-coir-950 lg:flex">
      {/* Mobile Sticky Top Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-palm-800 bg-palm-950 px-4 py-3 text-white shadow-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Vinayaga Coir Products logo"
            className="h-9 w-9 shrink-0 rounded-full bg-cream-50 object-contain p-0.5 ring-2 ring-coir-300/60"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-white">
              Vinayaga Coir Products
            </p>
            <p className="truncate text-[11px] text-palm-200">
              Owner: G Senthilkumar
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => setTab('billing')}
            className={`rounded-xl p-2 transition ${
              tab === 'billing'
                ? 'bg-coir-600 text-white'
                : 'text-cream-200 hover:bg-palm-800 hover:text-white'
            }`}
            title="GST Billing"
            aria-label="GST Billing"
          >
            <FileText className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTab('reports')}
            className={`rounded-xl p-2 transition ${
              tab === 'reports'
                ? 'bg-coir-600 text-white'
                : 'text-cream-200 hover:bg-palm-800 hover:text-white'
            }`}
            title="Salary & Reports"
            aria-label="Salary & Reports"
          >
            <BarChart3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`rounded-xl p-2 transition ${
              tab === 'settings'
                ? 'bg-coir-600 text-white'
                : 'text-cream-200 hover:bg-palm-800 hover:text-white'
            }`}
            title="Settings & Backup"
            aria-label="Settings & Backup"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            onClick={handleLogout}
            className="rounded-xl p-2 text-cream-200 transition hover:bg-palm-800 hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden bg-palm-950 text-cream-100 lg:flex lg:min-h-screen lg:w-64 lg:flex-col lg:border-r lg:border-palm-900">
        <div className="flex items-center gap-3 px-5 py-5">
          <img
            src="/logo.png"
            alt="Vinayaga Coir Products logo"
            className="h-11 w-11 shrink-0 rounded-full bg-cream-50 object-contain p-0.5 shadow-sm ring-2 ring-coir-300/60"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              Vinayaga Coir Products
            </p>
            <p className="truncate text-[11px] font-medium text-palm-300">
              Fibers · Ropes · Peat
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-coir-600 text-white shadow-sm'
                    : 'text-cream-200/90 hover:bg-palm-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-palm-900 p-4">
          <div className="rounded-2xl border border-palm-800 bg-palm-900/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-palm-300">
              Spreadsheet Export
            </p>
            <p className="mt-0.5 truncate text-xs text-cream-200">
              5 Sheets · Auto-Saved
            </p>
            <button
              onClick={handleDownloadExcel}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-palm-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-palm-500"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel (.xlsx)
            </button>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-palm-900/50 px-3 py-2.5">
            <img
              src="/owner.jpg"
              alt="G Senthilkumar"
              className="h-8 w-8 rounded-full object-cover object-top ring-2 ring-coir-300/60"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                G Senthilkumar
              </p>
              <p className="text-[11px] text-palm-300">Company Owner</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-palm-800 px-3 py-2 text-xs font-semibold text-cream-200 transition hover:bg-palm-900 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out ({admin.username})
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 lg:p-8 lg:pb-8">
        <div className="mx-auto max-w-6xl">
          {tab === 'dashboard' && (
            <DashboardView
              today={today}
              entries={todayEntries}
              totalWorkers={workers.length}
              health={health}
              onGoToAttendance={() => setTab('attendance')}
              onGoToWorkers={() => setTab('workers')}
              onGoToAdvances={() => setTab('advances')}
              onDownloadExcel={handleDownloadExcel}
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
        className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-coir-200 bg-cream-50/95 shadow-[0_-4px_16px_rgba(44,26,15,0.08)] backdrop-blur lg:hidden"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                active ? 'text-palm-800' : 'text-coir-500 active:text-coir-900'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                  active ? 'bg-palm-100 text-palm-800' : ''
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-coir-200 bg-white px-4 py-3 text-sm font-medium shadow-xl shadow-coir-900/15 lg:bottom-5 lg:left-auto lg:right-5 lg:max-w-md">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-palm-600" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <span className="text-coir-950">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
