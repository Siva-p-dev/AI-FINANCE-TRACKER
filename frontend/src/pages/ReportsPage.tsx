import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  FileDown,
  Printer,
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
import type { FinanceTrackReport, TrackAiAnalysis } from '../types/finance.ts';
import {
  escapeHtml,
  formatCurrency,
  formatRangeLabel,
} from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';
import { DateRangePicker } from '../components/DateRangePicker.tsx';

export function ReportsPage() {
  const { dateRange, setDateRange, currency, dataVersion, notify, theme, profile } =
    useApp();
  const [report, setReport] = useState<FinanceTrackReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<TrackAiAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setAnalysis(null);
    try {
      const res = await api.getFinanceTrackReport({
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
      });
      setReport(res);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to load finance track report.',
      );
    } finally {
      setLoading(false);
    }
  }, [dateRange.startDate, dateRange.endDate, notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const handleAnalyzeWithAi = async () => {
    if (!report || report.totals.transactionCount === 0) return;
    setAnalyzing(true);
    try {
      const res = await api.analyzeFinanceTrack({
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
      });
      setAnalysis(res.analysis);
      notify('success', 'AI analysis generated for the selected date range.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to analyze this date range.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCsvDownload = async () => {
    try {
      await api.downloadCsvReport({
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
      });
      notify('success', 'CSV finance track report downloaded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  const handleHtmlReportDownload = () => {
    if (!report) return;
    const rangeTitle = formatRangeLabel(
      dateRange.startDate || report.startDate,
      dateRange.endDate || report.endDate,
    );

    const catRows = report.categories
      .map(
        (c) => `
        <tr>
          <td>${escapeHtml(c.category)}</td>
          <td class="num">${escapeHtml(c.count)}</td>
          <td class="num">${escapeHtml(formatCurrency(c.amount, currency))}</td>
          <td class="num">${c.share.toFixed(1)}%</td>
          <td>
            <div class="bar-bg"><div class="bar-fill" style="width:${Math.min(100, c.share)}%;background:${escapeHtml(c.color)}"></div></div>
          </td>
        </tr>`,
      )
      .join('');

    const txRows = report.transactions
      .map(
        (tx) => `
        <tr>
          <td class="mono">${escapeHtml(tx.transactionDate)}</td>
          <td>${escapeHtml(tx.title)}</td>
          <td>${escapeHtml(tx.category)}</td>
          <td>${escapeHtml(tx.type)}</td>
          <td class="num mono ${tx.type === 'income' ? 'green' : 'red'}">${tx.type === 'income' ? '+' : '-'}${escapeHtml(formatCurrency(tx.amount, currency))}</td>
        </tr>`,
      )
      .join('');

    const aiSection = analysis
      ? `
      <section class="card">
        <h2>AI Finance Track Analysis</h2>
        <p>${escapeHtml(analysis.summary)}</p>
        <div class="grid-2">
          ${analysis.highlights
            .map(
              (h) => `
            <div class="mini-card">
              <div class="kicker">${escapeHtml(h.category)}</div>
              <p><strong>${escapeHtml(h.finding)}</strong></p>
              <p class="muted">${escapeHtml(h.action)}</p>
            </div>`,
            )
            .join('')}
        </div>
        <p class="tip"><strong>Key Saving Tip:</strong> ${escapeHtml(analysis.savingTip)}</p>
      </section>`
      : '';

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>FinWise AI — Finance Track Report (${escapeHtml(rangeTitle)})</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F8FAFC;color:#101828;margin:0;padding:32px;line-height:1.5}
  .wrap{max-width:960px;margin:0 auto}
  .header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #101828;padding-bottom:16px;margin-bottom:24px}
  h1{margin:0;font-size:24px}
  h2{margin:0 0 12px;font-size:16px}
  .muted{color:#64748B;font-size:12px;margin:4px 0 0}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px}
  .kpi{background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:16px}
  .kpi .lbl{font-size:11px;color:#64748B}
  .kpi .val{font-family:ui-monospace,monospace;font-size:20px;font-weight:700;margin-top:6px}
  .green{color:#12B76A}.red{color:#F04438}.purple{color:#7F56D9}
  .card{background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:20px;margin-bottom:20px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{padding:8px 10px;border-bottom:1px solid #E2E8F0;text-align:left}
  th{color:#64748B;font-weight:600;background:#F8FAFC}
  .num{text-align:right}.mono{font-family:ui-monospace,monospace}
  .bar-bg{height:8px;width:120px;background:#E2E8F0;border-radius:99px;overflow:hidden}
  .bar-fill{height:100%;border-radius:99px}
  .grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:12px}
  .mini-card{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px;font-size:12px}
  .kicker{font-size:11px;color:#7F56D9;font-weight:600;margin-bottom:4px}
  .tip{margin-top:12px;padding:10px 12px;background:#ECFDF3;border-radius:8px;font-size:12px}
  @media print{body{background:#fff;padding:16px}.card,.kpi{break-inside:avoid}}
</style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div>
        <div class="muted">FinWise AI — Finance Track Report</div>
        <h1>${escapeHtml(rangeTitle)}</h1>
        <div class="muted">Prepared for ${escapeHtml(profile?.fullName || profile?.email || 'Account')} · ${report.daysCovered} day(s) tracked</div>
      </div>
      <div class="muted mono">${escapeHtml(currency)} · ${report.totals.transactionCount} transactions</div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="lbl">Total Income</div><div class="val green">${escapeHtml(formatCurrency(report.totals.income, currency))}</div></div>
      <div class="kpi"><div class="lbl">Total Expenses</div><div class="val red">${escapeHtml(formatCurrency(report.totals.expense, currency))}</div></div>
      <div class="kpi"><div class="lbl">Net Savings</div><div class="val purple">${escapeHtml(formatCurrency(report.totals.netSavings, currency))}</div></div>
      <div class="kpi"><div class="lbl">Avg Daily Spend</div><div class="val">${escapeHtml(formatCurrency(report.totals.avgDailyExpense, currency))}</div></div>
    </div>

    ${aiSection}

    <section class="card">
      <h2>Spending Breakdown by Category</h2>
      <table>
        <thead><tr><th>Category</th><th class="num">Transactions</th><th class="num">Total Spent</th><th class="num">Share</th><th>Distribution</th></tr></thead>
        <tbody>${catRows || '<tr><td colspan="5">No expenses recorded in this date range.</td></tr>'}</tbody>
      </table>
    </section>

    <section class="card">
      <h2>Transaction Ledger</h2>
      <table>
        <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Type</th><th class="num">Amount</th></tr></thead>
        <tbody>${txRows || '<tr><td colspan="5">No transactions recorded in this date range.</td></tr>'}</tbody>
      </table>
    </section>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finwise-track-report-${dateRange.startDate || 'all'}-to-${dateRange.endDate || 'latest'}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('success', 'Downloadable finance track report saved.');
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

  const timelineData =
    report && report.daysCovered <= 45
      ? report.daily.map((d) => ({
          label: d.date.slice(5),
          income: d.income,
          expense: d.expense,
        }))
      : report
        ? report.monthly.map((m) => ({
            label: m.label,
            income: m.income,
            expense: m.expense,
          }))
        : [];

  const activeRangeLabel = formatRangeLabel(
    dateRange.startDate || report?.startDate || '',
    dateRange.endDate || report?.endDate || '',
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker value={dateRange} onChange={setDateRange} align="left" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any calendar range to analyze Food, Travel, and all spending categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAnalyzeWithAi}
            disabled={analyzing || !report || report.totals.transactionCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7F56D9] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#6941C6] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            <span>{analyzing ? 'Analyzing…' : 'Analyze with AI'}</span>
          </button>
          <button
            type="button"
            onClick={handleCsvDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleHtmlReportDownload}
            disabled={!report}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Download Report</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#101828] dark:bg-[#12B76A] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]" />
      ) : (
        <article className="space-y-6">
          {/* Statement Banner */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  FinWise AI Finance Track Statement
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#101828] dark:text-white">
                  {activeRangeLabel}
                </h2>
              </div>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {report.daysCovered} {report.daysCovered === 1 ? 'day' : 'days'} ·{' '}
                {report.totals.transactionCount} transactions · {currency}
              </p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Income</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#12B76A]">
                  {formatCurrency(report.totals.income, currency)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {formatCurrency(report.totals.avgDailyIncome, currency)} / day
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#F04438]">
                  {formatCurrency(report.totals.expense, currency)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {formatCurrency(report.totals.avgDailyExpense, currency)} / day
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Net Savings</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#7F56D9]">
                  {formatCurrency(report.totals.netSavings, currency)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {report.totals.savingsRate.toFixed(1)}% savings rate
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Top Category</p>
                <p className="mt-1 font-display text-xl font-semibold text-[#101828] dark:text-white">
                  {report.categories[0]?.category ?? 'None'}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {report.categories[0]
                    ? `${formatCurrency(report.categories[0].amount, currency)} (${report.categories[0].share.toFixed(1)}%)`
                    : 'No expenses yet'}
                </p>
              </div>
            </div>
          </div>

          {/* AI Track Analysis Panel */}
          {analysis && (
            <section className="rounded-xl border border-[#7F56D9]/30 bg-white dark:bg-[#111827] p-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                  AI Analysis for {activeRangeLabel}
                </h3>
                <span className="text-xs text-[#7F56D9]">Grounded in database</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {analysis.summary}
              </p>

              {analysis.highlights.length > 0 && (
                <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {analysis.highlights.map((h, i) => (
                    <div
                      key={`${h.category}-${i}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] p-4"
                    >
                      <p className="text-xs font-semibold text-[#7F56D9]">{h.category}</p>
                      <p className="mt-1 text-xs font-medium text-[#101828] dark:text-slate-100">
                        {h.finding}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {h.action}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {analysis.savingTip && (
                <p className="mt-4 rounded-lg bg-[#12B76A]/10 px-4 py-3 text-xs font-medium text-[#101828] dark:text-slate-100">
                  Savings Recommendation: {analysis.savingTip}
                </p>
              )}
            </section>
          )}

          {/* Charts & Graphs Grid */}
          {report.totals.transactionCount === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
              <BarChart3 className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-[#101828] dark:text-white">
                No transactions in {activeRangeLabel}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Choose a wider range from the calendar picker or add a new transaction.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Expense Category Pie Chart */}
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-5">
                  <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                    Category Share (Food, Travel & Others)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Share of total expenses for {activeRangeLabel}
                  </p>
                  {report.categories.length === 0 ? (
                    <div className="flex h-64 items-center justify-center text-xs text-slate-500">
                      No expenses recorded in this window.
                    </div>
                  ) : (
                    <>
                      <div className="mt-2 h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={report.categories}
                              dataKey="amount"
                              nameKey="category"
                              innerRadius={52}
                              outerRadius={82}
                              paddingAngle={2}
                            >
                              {report.categories.map((entry) => (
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
                      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                        {report.categories.map((item) => (
                          <li key={item.category} className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate">{item.category}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[#101828] dark:text-slate-100">
                              {item.share.toFixed(0)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </section>

                {/* Category Horizontal Bar Graph */}
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-7">
                  <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                    Category Spending Breakdown
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Exact totals across every expense category
                  </p>
                  {report.categories.length === 0 ? (
                    <div className="flex h-64 items-center justify-center text-xs text-slate-500">
                      No expenses recorded in this window.
                    </div>
                  ) : (
                    <div className="mt-4 h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={report.categories}
                          layout="vertical"
                          margin={{ left: 16, right: 16 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                          <XAxis
                            type="number"
                            tick={{ fill: tickColor, fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            type="category"
                            dataKey="category"
                            width={100}
                            tick={{ fill: tickColor, fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={tooltipStyle}
                            formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                          />
                          <Bar dataKey="amount" name="Spent" radius={[0, 4, 4, 0]}>
                            {report.categories.map((c) => (
                              <Cell key={c.category} fill={c.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </section>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Income vs Expense Over Time */}
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-7">
                  <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                    Income vs Expense ({report.daysCovered <= 45 ? 'Daily' : 'Monthly'})
                  </h3>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={timelineData}>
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
                          width={58}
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

                {/* Cumulative Net Cashflow */}
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-5">
                  <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                    Cumulative Cashflow Trend
                  </h3>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={report.cashflowTrend}>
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
                          width={58}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                        />
                        <Area
                          type="monotone"
                          dataKey="cumulative"
                          name="Cumulative Net"
                          stroke="#7F56D9"
                          strokeWidth={2}
                          fill="#7F56D9"
                          fillOpacity={0.14}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* Category Summary Table */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                  Detailed Category Breakdown
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2.5 pr-4">Category</th>
                        <th className="py-2.5 pr-4 text-right">Entries</th>
                        <th className="py-2.5 pr-4 text-right">Total Spent</th>
                        <th className="py-2.5 pr-4 text-right">Expense Share</th>
                        <th className="py-2.5">Distribution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.categories.map((c) => (
                        <tr key={c.category}>
                          <td className="py-2.5 pr-4 font-medium text-[#101828] dark:text-slate-100">
                            {c.category}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {c.count}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono text-xs font-medium tabular-nums text-[#101828] dark:text-slate-100">
                            {formatCurrency(c.amount, currency)}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {c.share.toFixed(1)}%
                          </td>
                          <td className="w-40 py-2.5">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, c.share)}%`,
                                  backgroundColor: c.color,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Transaction Ledger */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <h3 className="font-display text-base font-semibold text-[#101828] dark:text-white">
                  Transaction Ledger ({activeRangeLabel})
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Title</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2 pr-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {tx.transactionDate}
                          </td>
                          <td className="py-2 pr-3 font-medium text-[#101828] dark:text-slate-100">
                            {tx.title}
                          </td>
                          <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
                            {tx.category}
                          </td>
                          <td className="py-2 pr-3 capitalize text-slate-500 dark:text-slate-400">
                            {tx.type}
                          </td>
                          <td
                            className={`py-2 text-right font-mono font-medium tabular-nums ${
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
            </>
          )}
        </article>
      )}
    </div>
  );
}
