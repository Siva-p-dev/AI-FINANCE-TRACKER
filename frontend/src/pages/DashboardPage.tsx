import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.ts';
import type { DashboardSummary } from '../types/finance.ts';
import { useApp } from '../context/AppContext.tsx';
import { formatCurrency, formatMonthLabel } from '../shared/financeConstants.ts';

export function DashboardPage() {
  const {
    selectedMonth,
    currency,
    dataVersion,
    bumpDataVersion,
    notify,
    setQuickAddOpen,
    theme,
  } = useApp();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getDashboardSummary(selectedMonth);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const res = await api.seedSampleData();
      notify(
        'success',
        res.insertedTransactions > 0
          ? `Added ${res.insertedTransactions} sample transactions, budgets, and goals.`
          : 'Your ledger already contains transactions.',
      );
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load sample data.');
    } finally {
      setSeeding(false);
    }
  };

  const gridColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#1D2939' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F8FAFC' : '#101828',
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] lg:col-span-8" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#F04438]/30 bg-white dark:bg-[#111827] p-8 text-center">
        <AlertTriangle className="mx-auto h-6 w-6 text-[#F04438]" />
        <p className="mt-3 text-sm font-medium text-[#101828] dark:text-slate-100">
          {error}
        </p>
        <button
          type="button"
          onClick={load}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#101828] dark:bg-[#12B76A] px-4 py-2 text-sm font-medium text-white"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!data || data.transactionCount === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center">
        <Database className="mx-auto h-8 w-8 text-slate-400" />
        <h2 className="mt-4 font-display text-xl font-semibold text-[#101828] dark:text-white">
          Your ledger is ready
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
          Add your first income or expense transaction to unlock live dashboards,
          budget tracking, statistical predictions, and grounded AI insights. You can
          also load a sample 6-month ledger to explore every feature immediately.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0E9F5B]"
          >
            <Plus className="h-4 w-4" />
            <span>Add first transaction</span>
          </button>
          <button
            type="button"
            onClick={handleSeedSample}
            disabled={seeding}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
          >
            <span>{seeding ? 'Loading sample ledger…' : 'Load sample 6-month ledger'}</span>
          </button>
        </div>
      </div>
    );
  }

  const budgetAlerts = data.budgets.filter((b) => b.status !== 'on_track');

  return (
    <div className="space-y-6">
      {/* Budget Warning Strip */}
      {budgetAlerts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F04438]/30 bg-[#F04438]/5 px-5 py-3.5">
          <div className="flex items-center gap-3 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#F04438]" />
            <span className="text-[#101828] dark:text-slate-100">
              {budgetAlerts.length === 1
                ? `${budgetAlerts[0].category} budget is at ${budgetAlerts[0].percentage.toFixed(0)}% utilization for ${formatMonthLabel(selectedMonth)}.`
                : `${budgetAlerts.length} budgets need attention for ${formatMonthLabel(selectedMonth)}.`}
            </span>
          </div>
          <Link
            to="/budgets"
            className="text-xs font-medium text-[#F04438] hover:underline whitespace-nowrap"
          >
            Review budgets
          </Link>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Balance
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#101828] dark:text-white">
            {formatCurrency(data.totalBalance, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {data.transactionCount} recorded transactions
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Monthly Income
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#12B76A]">
            {formatCurrency(data.monthlyIncome, currency)}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            {data.incomeDeltaPct !== null ? (
              <>
                {data.incomeDeltaPct >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#12B76A]" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 text-[#F04438]" />
                )}
                <span className="tabular-nums">
                  {data.incomeDeltaPct >= 0 ? '+' : ''}
                  {data.incomeDeltaPct.toFixed(1)}% vs. last month
                </span>
              </>
            ) : (
              <span>{formatMonthLabel(selectedMonth)} credits</span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Monthly Expenses
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F04438]">
            {formatCurrency(data.monthlyExpenses, currency)}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            {data.expenseDeltaPct !== null ? (
              <>
                {data.expenseDeltaPct > 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#F04438]" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 text-[#12B76A]" />
                )}
                <span className="tabular-nums">
                  {data.expenseDeltaPct >= 0 ? '+' : ''}
                  {data.expenseDeltaPct.toFixed(1)}% vs. last month
                </span>
              </>
            ) : (
              <span>{formatMonthLabel(selectedMonth)} debits</span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Savings
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#7F56D9]">
            {formatCurrency(data.netMonthlySavings, currency)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {data.savingsRate.toFixed(1)}% savings rate · Goals{' '}
            {formatCurrency(data.totalGoalsSaved, currency)}
          </p>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                Income vs Expense
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Six-month comparison ending {formatMonthLabel(selectedMonth)}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Income</span>
              <span className="h-2.5 w-2.5 rounded-sm bg-[#12B76A]" />
              <span>Expense</span>
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F04438]" />
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlySeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                />
                <Bar dataKey="income" name="Income" fill="#12B76A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#F04438" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
            Expense Categories
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Breakdown for {formatMonthLabel(selectedMonth)}
          </p>
          {data.categoryBreakdown.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No expenses recorded this month.
            </div>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {data.categoryBreakdown.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-2 text-xs">
                {data.categoryBreakdown.slice(0, 5).map((item) => (
                  <li key={item.category} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#101828] dark:text-slate-100">
                      {formatCurrency(item.amount, currency)} · {item.share.toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
            Monthly Financial Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Net savings trend over the last 6 months
          </p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#7F56D9"
                  strokeWidth={2}
                  fill="#7F56D9"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
            Weekly Spending
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatMonthLabel(selectedMonth)} grouped by week
          </p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weeklySpending}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                />
                <Bar dataKey="expense" name="Spending" fill="#7F56D9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Progress & Insights Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Transactions */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              Recent Transactions
            </h2>
            <Link
              to="/transactions"
              className="text-xs font-medium text-[#12B76A] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-medium text-[#101828] dark:text-slate-100">
                      {tx.title}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500 dark:text-slate-400">
                      {tx.category}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {tx.transactionDate}
                    </td>
                    <td
                      className={`py-2.5 text-right font-mono text-sm font-medium tabular-nums ${
                        tx.type === 'income' ? 'text-[#12B76A]' : 'text-[#F04438]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Budget Progress & AI Insights */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                Budget Progress
              </h2>
              <Link
                to="/budgets"
                className="text-xs font-medium text-[#12B76A] hover:underline"
              >
                Manage
              </Link>
            </div>
            {data.budgets.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No budgets set for {formatMonthLabel(selectedMonth)}.
              </p>
            ) : (
              <div className="space-y-3.5">
                {data.budgets.slice(0, 4).map((b) => {
                  const barColor =
                    b.status === 'exceeded'
                      ? 'bg-[#F04438]'
                      : b.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-[#12B76A]';
                  return (
                    <div key={b.id}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[#101828] dark:text-slate-100">
                          {b.category}
                          {b.status === 'exceeded' && (
                            <span className="ml-2 text-[#F04438]">· Exceeded</span>
                          )}
                          {b.status === 'warning' && (
                            <span className="ml-2 text-amber-600 dark:text-amber-400">
                              · 80%+ used
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatCurrency(b.spent, currency)} /{' '}
                          {formatCurrency(b.limit, currency)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${Math.min(100, b.percentage)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                Savings Progress
              </h2>
              <Link
                to="/goals"
                className="text-xs font-medium text-[#12B76A] hover:underline"
              >
                View goals
              </Link>
            </div>
            {data.savingsGoals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No savings goals created yet.
              </p>
            ) : (
              <div className="space-y-3.5">
                {data.savingsGoals.slice(0, 3).map((g) => (
                  <div key={g.id}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[#101828] dark:text-slate-100">
                        {g.title}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {g.progress.toFixed(1)}% · {formatCurrency(g.currentAmount, currency)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#7F56D9]"
                        style={{ width: `${Math.min(100, g.progress)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* AI Financial Insights Snapshot */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              Financial Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generated directly from your {formatMonthLabel(selectedMonth)} transactions
            </p>
          </div>
          <Link
            to="/insights"
            className="text-xs font-medium text-[#7F56D9] hover:underline whitespace-nowrap"
          >
            Open AI Insights
          </Link>
        </div>
        {data.insights.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Insights appear as transactions are added for this month.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.insights.slice(0, 3).map((ins, i) => (
              <div
                key={ins.id ?? `${ins.title}-${i}`}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] p-4"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ins.category} · {ins.metricLabel}
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-[#101828] dark:text-white">
                  {ins.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {ins.summary}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
