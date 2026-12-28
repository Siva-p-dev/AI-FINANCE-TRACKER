import { useCallback, useEffect, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.ts';
import type { PredictionData } from '../types/finance.ts';
import { formatCurrency } from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';

export function PredictionsPage() {
  const { selectedMonth, currency, dataVersion, notify, theme } = useApp();
  const [data, setData] = useState<PredictionData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getPredictions(selectedMonth);
      setData(res);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to compute predictions.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const gridColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#1D2939' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
    borderRadius: '8px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F8FAFC' : '#101828',
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-white">
          Expense Predictions for {data.nextMonthLabel}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {data.methodology} ({data.monthsAnalyzed} historical{' '}
          {data.monthsAnalyzed === 1 ? 'month' : 'months'} analyzed)
        </p>
      </div>

      {/* Forecast KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Predicted Expense ({data.nextMonthLabel})
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F04438]">
            {formatCurrency(data.predictedExpense, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            3-month avg: {formatCurrency(data.movingAverageExpense, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Projected Income ({data.nextMonthLabel})
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#12B76A]">
            {formatCurrency(data.predictedIncome, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Forecasted credit trend
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Potential Savings</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#7F56D9]">
            {formatCurrency(data.predictedSavings, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Projected income minus expense
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Spending Trajectory</p>
          <p className="mt-2 flex items-center gap-2 font-display text-lg font-semibold capitalize text-[#101828] dark:text-white">
            {data.trendDirection === 'increasing' ? (
              <TrendingUp className="h-5 w-5 text-[#F04438]" />
            ) : (
              <TrendingDown className="h-5 w-5 text-[#12B76A]" />
            )}
            <span>{data.trendDirection}</span>
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            Slope: {data.linearSlopePerMonth >= 0 ? '+' : ''}
            {formatCurrency(data.linearSlopePerMonth, currency)} / mo
          </p>
        </div>
      </div>

      {/* Actual vs Predicted Line Chart */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              Actual vs Predicted Monthly Expenses
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Solid lines show historical actuals; dashed lines show forecasted projections.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-[#F04438]" />
              Actual Expense
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#7F56D9]" />
              Predicted Expense
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-[#12B76A]" />
              Actual Income
            </span>
          </div>
        </div>

        {data.timeline.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            Record transactions across multiple months to generate forecasts.
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.timeline}>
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
                  width={64}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) =>
                    v === null || v === undefined
                      ? '—'
                      : formatCurrency(Number(v), currency)
                  }
                />
                <Line
                  type="monotone"
                  dataKey="actualIncome"
                  name="Actual Income"
                  stroke="#12B76A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="actualExpense"
                  name="Actual Expense"
                  stroke="#F04438"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedExpense"
                  name="Predicted Expense (Forecast)"
                  stroke="#7F56D9"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 4, fill: '#7F56D9' }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedIncome"
                  name="Predicted Income (Forecast)"
                  stroke="#0E9384"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: '#0E9384' }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Category-wise Predictions */}
      {data.categoryForecasts.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              Expected Category-Wise Expenses ({data.nextMonthLabel})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Last Actual</th>
                  <th className="px-5 py-3 text-right">3-Mo Moving Avg</th>
                  <th className="px-5 py-3 text-right">Predicted Next</th>
                  <th className="px-5 py-3 text-right">Est. Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.categoryForecasts.map((c) => (
                  <tr key={c.category}>
                    <td className="px-5 py-3 font-medium text-[#101828] dark:text-slate-100">
                      {c.category}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(c.lastActual, currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(c.movingAverage, currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#7F56D9]">
                      {formatCurrency(c.predictedNext, currency)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono text-xs tabular-nums ${
                        c.changePct > 8
                          ? 'text-[#F04438]'
                          : c.changePct < -5
                            ? 'text-[#12B76A]'
                            : 'text-slate-500'
                      }`}
                    >
                      {c.changePct >= 0 ? '+' : ''}
                      {c.changePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
