import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.ts';
import type { AnalyticsData } from '../types/finance.ts';
import { formatCurrency } from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';
import { DateRangePicker } from '../components/DateRangePicker.tsx';

type Granularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export function AnalyticsPage() {
  const { currency, dataVersion, notify, theme, dateRange, setDateRange } = useApp();
  const [granularity, setGranularity] = useState<Granularity>('daily');
  const startDate = dateRange.startDate;
  const endDate = dateRange.endDate;
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAnalytics({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setData(res);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const handleExport = async () => {
    try {
      await api.downloadCsvReport({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      notify('success', 'Analytics CSV exported.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Export failed.');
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

  const activeSeries = data
    ? granularity === 'daily'
      ? data.daily.map((d) => ({ label: d.date.slice(5), income: d.income, expense: d.expense }))
      : granularity === 'weekly'
        ? data.weekly
        : granularity === 'monthly'
          ? data.monthly
          : data.yearly.map((y) => ({ label: y.year, income: y.income, expense: y.expense }))
    : [];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg bg-slate-100 dark:bg-[#1D2939] p-1">
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  granularity === g
                    ? 'bg-white dark:bg-[#101828] text-[#101828] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <DateRangePicker value={dateRange} onChange={setDateRange} align="left" />
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-[#101828] dark:bg-[#12B76A] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>Download CSV</span>
        </button>
      </div>

      {loading || !data ? (
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Range Income</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#12B76A]">
                {formatCurrency(data.totals.income, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Range Expenses</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#F04438]">
                {formatCurrency(data.totals.expense, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Net Savings</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#7F56D9]">
                {formatCurrency(data.totals.netSavings, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Savings Rate</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#101828] dark:text-white">
                {data.totals.savingsRate.toFixed(1)}%
              </p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
            <h2 className="font-display text-base font-semibold capitalize text-[#101828] dark:text-white">
              {granularity} Income vs Expense Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {data.totals.transactionCount} transactions in selected range
            </p>
            {activeSeries.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No transactions in the selected range.
              </div>
            ) : (
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: tickColor, fontSize: 11 }}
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
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-6">
              <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                Category-Wise Spending
              </h2>
              {data.categories.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                  No expenses in selected range.
                </div>
              ) : (
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categories} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                      <XAxis type="number" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={96}
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                      />
                      <Bar dataKey="amount" name="Spent" radius={[0, 4, 4, 0]}>
                        {data.categories.map((c) => (
                          <Cell key={c.category} fill={c.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-6">
              <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                Monthly Savings Trend
              </h2>
              {data.monthly.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                  No monthly data in selected range.
                </div>
              ) : (
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthly}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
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
                        fillOpacity={0.14}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
