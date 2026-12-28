import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function LoginPage() {
  const { user, authLoading, loginUser } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await loginUser(trimmedEmail, password, rememberMe);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] lg:grid-cols-12">
      {/* Left Visual Column */}
      <div className="relative hidden flex-col justify-between bg-[#101828] p-12 text-white lg:col-span-6 lg:flex">
        <div>
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white"
          >
            FinWise AI
          </Link>
          <h1 className="mt-12 max-w-md font-display text-4xl font-bold leading-tight tracking-tight [text-wrap:balance]">
            Your private ledger, budgets, and AI financial analyst.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Track income and expenses across every category, monitor real-time budget
            alerts, forecast future spending statistically, and query your actual
            financial history with Gemini.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10">
          <img
            src="/src/assets/images/hero_fintech_workspace_1798364287834.jpg"
            alt="FinWise AI executive desk"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover opacity-90"
          />
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-slate-300">
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-[#12B76A]" />
            Per-user data isolation
          </span>
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-[#12B76A]" />
            Relational MySQL storage
          </span>
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-[#12B76A]" />
            Server-side Gemini API
          </span>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="flex flex-col justify-center px-6 py-12 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-[#101828] dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to home</span>
          </Link>

          <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#12B76A]/10 text-[#12B76A]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-[#101828] dark:text-white">
              Sign in to FinWise AI
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Enter your email and password to access your private finance dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] py-2.5 pl-10 pr-3.5 text-sm text-[#101828] dark:text-white placeholder:text-slate-400 focus:border-[#7F56D9] focus:outline-none focus:ring-2 focus:ring-[#7F56D9]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] py-2.5 pl-10 pr-10 text-sm text-[#101828] dark:text-white placeholder:text-slate-400 focus:border-[#7F56D9] focus:outline-none focus:ring-2 focus:ring-[#7F56D9]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#12B76A]"
                  />
                  <span>Remember me</span>
                </label>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#F04438]/30 bg-[#F04438]/10 px-3.5 py-2.5 text-xs font-medium text-[#F04438]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center rounded-lg bg-[#101828] dark:bg-[#12B76A] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D2939] dark:hover:bg-[#0E9F5B] disabled:opacity-60"
              >
                {loading ? 'Signing in…' : 'Login'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#7F56D9] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
