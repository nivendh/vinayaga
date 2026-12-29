import { FormEvent, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  FileText,
  Lock,
  LogIn,
  ShieldCheck,
  Truck,
} from 'lucide-react';

interface LoginViewProps {
  onLogin: (username: string, password: string) => Promise<void>;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const highlights = [
    { icon: CalendarCheck, title: 'Daily Attendance', sub: 'வருகை பதிவு' },
    { icon: BarChart3, title: 'Salary & P/L', sub: 'சம்பளம் / லாபம்' },
    { icon: Truck, title: 'Husk & Exports', sub: 'கொழுமுதல் & ஏற்றுமதி' },
    { icon: FileText, title: 'GST Billing', sub: 'Tax Invoice / PDF' },
  ];

  return (
    <div className="brand-login-bg flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_24px_70px_-15px_rgba(2,44,34,0.22)] animate-fade-up lg:grid-cols-12">
        {/* Left Emerald Brand Showcase */}
        <div className="brand-hero relative flex flex-col justify-between p-7 text-white sm:p-9 lg:col-span-5">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-3">
              <div className="rounded-2xl bg-white/95 p-1.5 shadow-lg ring-2 ring-emerald-300/40">
                <img
                  src="/logo.png"
                  alt="Vinayaga Coir Products logo"
                  className="h-14 w-14 rounded-xl object-contain"
                />
              </div>
              <div>
                <h1 className="text-xl font-extrabold leading-tight tracking-tight text-white">
                  Vinayaga Coir
                </h1>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-200">
                  Products
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-emerald-100/90">
              Fibers · Ropes · Peat Blocks. Manage your daily workforce, payroll,
              husk procurement, vehicles, exports &amp; GST billing in one place.
            </p>

            <div className="mt-6 hidden grid-cols-2 gap-2.5 lg:grid">
              {highlights.map((h) => {
                const Icon = h.icon;
                return (
                  <div
                    key={h.title}
                    className="rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"
                  >
                    <Icon className="h-4 w-4 text-emerald-200" />
                    <p className="mt-2 text-xs font-bold text-white">{h.title}</p>
                    <p className="text-[10px] font-medium text-emerald-200/90">
                      {h.sub}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 mt-6 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm lg:mt-8">
            <img
              src="/owner.jpg"
              alt="G Senthilkumar"
              className="h-10 w-10 rounded-full border-2 border-emerald-300/60 object-cover object-top"
            />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                Managing Owner
              </p>
              <p className="text-sm font-bold text-white">G Senthilkumar</p>
            </div>
          </div>
        </div>

        {/* Right Crisp White Login Form */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
          <div className="mx-auto w-full max-w-sm">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Secure Admin Portal
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
              Welcome back
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in to access attendance, salary &amp; business dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                  Username
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-medium text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-4 text-sm font-medium text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:from-emerald-800 hover:to-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {loading ? 'Signing in...' : 'Sign In to Dashboard'}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] font-medium text-slate-400">
              Auto-locks after 15 min inactivity · Protected workspace
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
