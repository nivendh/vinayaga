import { FormEvent, useState } from 'react';
import { Lock, LogIn, ShieldCheck } from 'lucide-react';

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

  return (
    <div className="brand-login-bg flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-coir-200/80 bg-cream-50 shadow-2xl shadow-coir-900/15">
        {/* Brand Header Strip */}
        <div className="brand-hero px-8 pb-7 pt-8 text-center text-white">
          <div className="mx-auto inline-flex rounded-full bg-cream-50 p-1.5 shadow-lg ring-4 ring-coir-300/40">
            <img
              src="/logo.png"
              alt="Vinayaga Coir Products logo"
              className="h-24 w-24 rounded-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            Vinayaga Coir Products
          </h1>
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-palm-200">
            Fibers · Ropes · Peat Blocks
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 backdrop-blur-sm">
            <img
              src="/owner.jpg"
              alt="G Senthilkumar"
              className="h-7 w-7 rounded-full object-cover object-top ring-2 ring-coir-300/60"
            />
            <span className="text-xs font-medium text-cream-50">
              Owner: <strong>G Senthilkumar</strong>
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-7 sm:p-8">
          <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-coir-700">
            <ShieldCheck className="h-4 w-4 text-palm-700" />
            Admin Attendance &amp; Payroll Portal
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-coir-900">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-coir-200 bg-white px-4 py-2.5 text-sm text-coir-950 shadow-sm focus:border-palm-600 focus:outline-none focus:ring-2 focus:ring-palm-600/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-coir-900">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-coir-400" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-coir-200 bg-white py-2.5 pl-10 pr-4 text-sm text-coir-950 shadow-sm focus:border-palm-600 focus:outline-none focus:ring-2 focus:ring-palm-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-palm-700 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-palm-900/20 transition hover:bg-palm-800 active:scale-[0.99] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
