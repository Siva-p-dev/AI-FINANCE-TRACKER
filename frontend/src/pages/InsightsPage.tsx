import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api.ts';
import type { BudgetItem, CategoryBreakdownItem, InsightItem } from '../types/finance.ts';
import { formatCurrency, formatMonthLabel } from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';

export function InsightsPage() {
  const { selectedMonth, currency, dataVersion, notify } = useApp();
  const [insights, setInsights] = useState<InsightItem[]>([]);
  const [source, setSource] = useState<'gemini' | 'statistical'>('statistical');
  const [categories, setCategories] = useState<CategoryBreakdownItem[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [savingsRate, setSavingsRate] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [txCount, setTxCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getInsights(selectedMonth);
      setInsights(res.insights);
      setSource(res.source);
      setCategories(res.summary.categoryBreakdown);
      setBudgets(res.summary.budgets);
      setSavingsRate(res.summary.savingsRate);
      setMonthlyExpenses(res.summary.monthlyExpenses);
      setTxCount(res.summary.transactionCount);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load insights.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.generateInsights(selectedMonth);
      setInsights(res.insights);
      setSource('gemini');
      notify('success', 'Personalized AI insights updated from your database.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to generate AI insights.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-white">
            AI Spending Analysis — {formatMonthLabel(selectedMonth)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Source: {source === 'gemini' ? 'Gemini analysis saved in database' : 'Computed ledger heuristics'} · Refresh to generate fresh Gemini commentary
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating || txCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-[#7F56D9] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#6941C6] disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Generating…' : 'Generate AI insights'}</span>
        </button>
      </div>

      {/* Metrics summary strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Spend</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#F04438]">
            {formatCurrency(monthlyExpenses, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Savings Rate</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#12B76A]">
            {savingsRate.toFixed(1)}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Budgets Tracked</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#101828] dark:text-white">
            {budgets.length}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
            />
          ))}
        </div>
      ) : insights.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Lightbulb className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-[#101828] dark:text-white">
            No insights available yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add income and expense transactions to analyze your spending habits.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {insights.map((ins, i) => {
            const Icon =
              ins.severity === 'positive'
                ? CheckCircle2
                : ins.severity === 'alert' || ins.severity === 'warning'
                  ? AlertTriangle
                  : Info;
            const iconColor =
              ins.severity === 'positive'
                ? 'text-[#12B76A]'
                : ins.severity === 'alert'
                  ? 'text-[#F04438]'
                  : ins.severity === 'warning'
                    ? 'text-amber-500'
                    : 'text-[#7F56D9]';
            return (
              <div
                key={ins.id ?? `${ins.title}-${i}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
                    <span>{ins.category}</span>
                    {ins.metricLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#101828] dark:text-slate-200">
                          {ins.metricLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <h3 className="mt-2.5 font-display text-base font-semibold text-[#101828] dark:text-white">
                  {ins.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {ins.summary}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Month-over-Month Category Table */}
      {categories.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              Month-over-Month Category Comparison
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Previous Month</th>
                  <th className="px-5 py-3 text-right">Current Month</th>
                  <th className="px-5 py-3 text-right">Change</th>
                  <th className="px-5 py-3 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((c) => (
                  <tr key={c.category}>
                    <td className="px-5 py-3 font-medium text-[#101828] dark:text-slate-100">
                      {c.category}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(c.previousAmount, currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-medium tabular-nums text-[#101828] dark:text-slate-100">
                      {formatCurrency(c.amount, currency)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono text-xs tabular-nums ${
                        c.changePct > 10
                          ? 'text-[#F04438]'
                          : c.changePct < 0
                            ? 'text-[#12B76A]'
                            : 'text-slate-500'
                      }`}
                    >
                      {c.changePct >= 0 ? '+' : ''}
                      {c.changePct.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {c.share.toFixed(1)}%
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
