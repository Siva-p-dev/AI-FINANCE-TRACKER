import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, ShieldCheck, Target, TrendingUp, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-slate-100 dark:bg-[#1D2939] text-slate-400`}
      >
        <BarChart3 className="h-10 w-10" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage() {
  const { user } = useApp();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#101828] dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#101828] dark:text-white whitespace-nowrap shrink-0"
          >
            FinWise AI
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a
              href="#features"
              className="transition-colors hover:text-[#101828] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#101828] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#forecasting"
              className="transition-colors hover:text-[#101828] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Forecasting
            </a>
            <a
              href="#security"
              className="transition-colors hover:text-[#101828] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!user && (
              <Link
                to="/register"
                className="text-xs font-medium text-slate-600 hover:text-[#101828] dark:text-slate-300 dark:hover:text-white whitespace-nowrap"
              >
                Create account
              </Link>
            )}
            <Link
              to={user ? '/dashboard' : '/login'}
              className="rounded-lg bg-[#101828] dark:bg-[#12B76A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D2939] dark:hover:bg-[#0E9F5B] whitespace-nowrap shrink-0"
            >
              {user ? 'Open dashboard' : 'Sign in'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="mx-auto max-w-[1200px] px-6 py-16 lg:py-24">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#12B76A]">
              Personal finance ledger · Budgeting · Statistical forecasting
            </p>
            <h1 className="mt-4 max-w-xl font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#101828] dark:text-white [text-wrap:balance]">
              Clarity over every rupee you earn, spend, and save.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
              FinWise AI organizes your real income and expense transactions in a
              relational database, tracks monthly budget thresholds, forecasts
              upcoming spending with regression models, and answers questions from
              your actual ledger.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0E9F5B] whitespace-nowrap"
              >
                <span>{user ? 'Go to dashboard' : 'Get started'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center px-2 py-3 text-sm font-medium text-slate-700 underline-offset-4 hover:text-[#101828] hover:underline dark:text-slate-300 dark:hover:text-white whitespace-nowrap"
              >
                See how it works
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <ResilientImage
                src="/src/assets/images/hero_fintech_workspace_1798364287834.jpg"
                alt="Minimalist executive desk beside floor-to-ceiling windows with laptop and financial grid notebook"
                className="h-full min-h-[280px] w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Quiet 4-Column Capability Strip */}
        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Expense tracking', detail: '10 expense and 5 income categories' },
            { label: 'Budget guardrails', detail: 'Alerts at 80% and over-budget states' },
            { label: 'Forecast engine', detail: 'Linear regression and 3-month average' },
            { label: 'Grounded assistant', detail: 'Answers strictly from your database' },
          ].map((item) => (
            <div key={item.label} className="bg-white dark:bg-[#111827] px-5 py-4">
              <p className="text-sm font-semibold text-[#101828] dark:text-white">
                {item.label}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities — Asymmetric Bento */}
      <section
        id="features"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] py-20"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#101828] dark:text-white">
              Built as a complete personal finance workspace
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              Every figure on your dashboard is calculated live from your stored
              transactions, budgets, and savings goals.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] p-8 lg:col-span-7">
              <div>
                <Wallet className="h-5 w-5 text-[#12B76A]" />
                <h3 className="mt-4 font-display text-xl font-semibold text-[#101828] dark:text-white">
                  01. Structured income, expenses, and category budgets
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Log salary credits, freelancing income, rent, groceries, bills, and
                  discretionary purchases with full search and filtering. Assign an
                  overall monthly limit plus category budgets that warn you at 80%
                  utilization and flag overspending automatically.
                </p>
              </div>
              <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                <ResilientImage
                  src="/src/assets/images/landing_analytics_editorial_1798364288384.jpg"
                  alt="Editorial overhead view of minimalist financial planning desk with ledger notebooks and tablet"
                  className="h-56 w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col gap-6 lg:col-span-5">
              <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] p-7">
                <TrendingUp className="h-5 w-5 text-[#7F56D9]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#101828] dark:text-white">
                  02. Grounded AI financial assistant
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Ask how your spending compares with last month, which category grew
                  fastest, or how much you can save. The server injects your real
                  ledger context before querying Gemini so no numbers are invented.
                </p>
              </div>

              <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] p-7">
                <Target className="h-5 w-5 text-[#12B76A]" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#101828] dark:text-white">
                  03. Savings goals and interactive reports
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Plan milestones such as buying a laptop or building an emergency
                  fund with target dates, remaining balances, and visual progress.
                  Export filtered transactions to CSV or print clean PDF summaries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-[1200px] px-6 py-20"
      >
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#101828] dark:text-white">
              How FinWise AI works
            </h2>
            <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {[
                {
                  step: '01',
                  title: 'Create your private workspace',
                  desc: 'Register with your email and password. Every query is isolated strictly to your authenticated user ID in MySQL.',
                },
                {
                  step: '02',
                  title: 'Record transactions and monthly budgets',
                  desc: 'Add real income and expenses or load a sample 6-month ledger to test charts and forecasts immediately.',
                },
                {
                  step: '03',
                  title: 'Review insights, forecasts, and reports',
                  desc: 'Inspect daily to yearly trends, project next month expenses via regression, and chat with your data.',
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-5 py-5">
                  <span className="font-mono text-sm font-medium tabular-nums text-slate-400">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[#101828] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <ResilientImage
                src="/src/assets/images/landing_savings_calm_1798364288476.jpg"
                alt="Sunlit minimalist home study nook with walnut desk and journal"
                className="h-full min-h-[280px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Forecasting & Security Band */}
      <section
        id="forecasting"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] py-16"
      >
        <div
          id="security"
          className="mx-auto grid max-w-[1200px] gap-10 px-6 md:grid-cols-2"
        >
          <div>
            <BarChart3 className="h-5 w-5 text-[#7F56D9]" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#101828] dark:text-white">
              Transparent statistical forecasting
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Upcoming monthly and category expenses combine Ordinary Least Squares
              linear regression with a 3-month trailing moving average. Forecasted
              values are always clearly separated from actual historical totals.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-5 w-5 text-[#12B76A]" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#101828] dark:text-white">
              Server-verified authentication and isolation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              All API routes verify HTTP-only JWT tokens on the server, run
              parameterized MySQL queries scoped to the signed-in account, and
              keep your Gemini API key exclusively in backend environment variables.
            </p>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-[#101828] dark:text-white">
              FinWise AI
            </span>
            <span aria-hidden="true">·</span>
            <span>Intelligent Personal Finance Manager</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-[#101828] dark:hover:text-white">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#101828] dark:hover:text-white">
              How it works
            </a>
            <Link to="/auth" className="hover:text-[#101828] dark:hover:text-white">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
