import type {
  DbBudget,
  DbSavingsGoal,
  DbTransaction,
} from '../models/queries.ts';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatMonthLabel,
  getNextMonth,
  getPreviousMonth,
} from '../shared/financeConstants.ts';

function num(v: string | number | null | undefined): number {
  const parsed = Number(v ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function txMonth(tx: DbTransaction): string {
  return tx.transactionDate.slice(0, 7);
}

export interface BudgetWithProgress {
  id: number;
  month: string;
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'on_track' | 'warning' | 'exceeded';
}

export function computeBudgetProgress(
  month: string,
  budgetRows: DbBudget[],
  txRows: DbTransaction[],
): BudgetWithProgress[] {
  const monthExpenses = txRows.filter(
    (t) => t.type === 'expense' && txMonth(t) === month,
  );
  const totalSpent = monthExpenses.reduce((s, t) => s + num(t.amount), 0);
  const byCategory: Record<string, number> = {};
  for (const tx of monthExpenses) {
    byCategory[tx.category] = (byCategory[tx.category] ?? 0) + num(tx.amount);
  }

  return budgetRows.map((b) => {
    const limit = num(b.amount);
    const spent =
      b.category === 'Overall' ? totalSpent : (byCategory[b.category] ?? 0);
    const remaining = limit - spent;
    const percentage = limit > 0 ? round2((spent / limit) * 100) : 0;
    const status: BudgetWithProgress['status'] =
      percentage > 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'on_track';
    return {
      id: b.id,
      month: b.month,
      category: b.category,
      limit: round2(limit),
      spent: round2(spent),
      remaining: round2(remaining),
      percentage,
      status,
    };
  });
}

export function computeDashboardSummary(
  month: string,
  allTx: DbTransaction[],
  budgetRows: DbBudget[],
  goals: DbSavingsGoal[],
) {
  const prevMonth = getPreviousMonth(month);

  let totalIncomeAll = 0;
  let totalExpenseAll = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let prevMonthlyIncome = 0;
  let prevMonthlyExpenses = 0;

  const categoryExpenseMap: Record<string, number> = {};
  const prevCategoryExpenseMap: Record<string, number> = {};

  for (const tx of allTx) {
    const amt = num(tx.amount);
    const m = txMonth(tx);
    if (tx.type === 'income') {
      totalIncomeAll += amt;
      if (m === month) monthlyIncome += amt;
      if (m === prevMonth) prevMonthlyIncome += amt;
    } else {
      totalExpenseAll += amt;
      if (m === month) {
        monthlyExpenses += amt;
        categoryExpenseMap[tx.category] =
          (categoryExpenseMap[tx.category] ?? 0) + amt;
      }
      if (m === prevMonth) {
        prevMonthlyExpenses += amt;
        prevCategoryExpenseMap[tx.category] =
          (prevCategoryExpenseMap[tx.category] ?? 0) + amt;
      }
    }
  }

  const totalBalance = round2(totalIncomeAll - totalExpenseAll);
  const netMonthlySavings = round2(monthlyIncome - monthlyExpenses);
  const savingsRate =
    monthlyIncome > 0 ? round2((netMonthlySavings / monthlyIncome) * 100) : 0;

  const totalGoalsSaved = round2(
    goals.reduce((s, g) => s + num(g.currentAmount), 0),
  );
  const totalGoalsTarget = round2(
    goals.reduce((s, g) => s + num(g.targetAmount), 0),
  );

  // Last 6 months series ending at `month`
  const monthlySeries: Array<{
    month: string;
    label: string;
    income: number;
    expense: number;
    savings: number;
  }> = [];
  const monthsList: string[] = [];
  let cursor = month;
  for (let i = 0; i < 6; i++) {
    monthsList.unshift(cursor);
    cursor = getPreviousMonth(cursor);
  }
  for (const m of monthsList) {
    let inc = 0;
    let exp = 0;
    for (const tx of allTx) {
      if (txMonth(tx) === m) {
        if (tx.type === 'income') inc += num(tx.amount);
        else exp += num(tx.amount);
      }
    }
    monthlySeries.push({
      month: m,
      label: formatMonthLabel(m),
      income: round2(inc),
      expense: round2(exp),
      savings: round2(inc - exp),
    });
  }

  // Category pie chart
  const categoryBreakdown = Object.entries(categoryExpenseMap)
    .map(([category, amount]) => {
      const prev = prevCategoryExpenseMap[category] ?? 0;
      const changePct =
        prev > 0 ? round2(((amount - prev) / prev) * 100) : amount > 0 ? 100 : 0;
      return {
        category,
        amount: round2(amount),
        previousAmount: round2(prev),
        changePct,
        share:
          monthlyExpenses > 0
            ? round2((amount / monthlyExpenses) * 100)
            : 0,
        color: CATEGORY_COLORS[category] ?? '#64748B',
      };
    })
    .sort((a, b) => b.amount - a.amount);

  // Weekly spending buckets within selected month (Weeks 1–5)
  const weeklySpending = [1, 2, 3, 4, 5].map((week) => ({
    label: `Week ${week}`,
    expense: 0,
    income: 0,
  }));
  for (const tx of allTx) {
    if (txMonth(tx) !== month) continue;
    const day = Number(tx.transactionDate.slice(8, 10)) || 1;
    const idx = Math.min(4, Math.floor((day - 1) / 7));
    if (tx.type === 'expense') {
      weeklySpending[idx].expense = round2(
        weeklySpending[idx].expense + num(tx.amount),
      );
    } else {
      weeklySpending[idx].income = round2(
        weeklySpending[idx].income + num(tx.amount),
      );
    }
  }

  const budgetsWithProgress = computeBudgetProgress(month, budgetRows, allTx);
  const recentTransactions = allTx.slice(0, 6).map((t) => ({
    ...t,
    amount: num(t.amount),
  }));

  const incomeDeltaPct =
    prevMonthlyIncome > 0
      ? round2(((monthlyIncome - prevMonthlyIncome) / prevMonthlyIncome) * 100)
      : null;
  const expenseDeltaPct =
    prevMonthlyExpenses > 0
      ? round2(
          ((monthlyExpenses - prevMonthlyExpenses) / prevMonthlyExpenses) * 100,
        )
      : null;

  return {
    month,
    totalBalance,
    monthlyIncome: round2(monthlyIncome),
    monthlyExpenses: round2(monthlyExpenses),
    netMonthlySavings,
    savingsRate,
    totalGoalsSaved,
    totalGoalsTarget,
    prevMonthlyIncome: round2(prevMonthlyIncome),
    prevMonthlyExpenses: round2(prevMonthlyExpenses),
    incomeDeltaPct,
    expenseDeltaPct,
    transactionCount: allTx.length,
    monthlySeries,
    categoryBreakdown,
    weeklySpending,
    budgets: budgetsWithProgress,
    savingsGoals: goals.map((g) => ({
      ...g,
      targetAmount: num(g.targetAmount),
      currentAmount: num(g.currentAmount),
      progress:
        num(g.targetAmount) > 0
          ? round2(
              Math.min(100, (num(g.currentAmount) / num(g.targetAmount)) * 100),
            )
          : 0,
      remaining: round2(
        Math.max(0, num(g.targetAmount) - num(g.currentAmount)),
      ),
    })),
    recentTransactions,
  };
}

export function computeAnalytics(
  allTx: DbTransaction[],
  startDate?: string,
  endDate?: string,
) {
  const filtered = allTx.filter((tx) => {
    if (startDate && tx.transactionDate < startDate) return false;
    if (endDate && tx.transactionDate > endDate) return false;
    return true;
  });

  // Daily
  const dailyMap = new Map<string, { date: string; income: number; expense: number }>();
  // Weekly (ISO year-week bucket via start of week)
  const weeklyMap = new Map<string, { label: string; income: number; expense: number }>();
  // Monthly
  const monthlyMap = new Map<
    string,
    { month: string; label: string; income: number; expense: number; savings: number }
  >();
  // Yearly
  const yearlyMap = new Map<
    string,
    { year: string; income: number; expense: number; savings: number }
  >();
  // Category
  const categoryMap = new Map<string, { category: string; amount: number; count: number; color: string }>();

  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of filtered) {
    const amt = num(tx.amount);
    const isIncome = tx.type === 'income';
    if (isIncome) totalIncome += amt;
    else totalExpense += amt;

    // Daily
    const dEntry = dailyMap.get(tx.transactionDate) ?? {
      date: tx.transactionDate,
      income: 0,
      expense: 0,
    };
    if (isIncome) dEntry.income = round2(dEntry.income + amt);
    else dEntry.expense = round2(dEntry.expense + amt);
    dailyMap.set(tx.transactionDate, dEntry);

    // Weekly (Monday start)
    const dt = new Date(`${tx.transactionDate}T00:00:00`);
    const dayOffset = (dt.getDay() + 6) % 7;
    dt.setDate(dt.getDate() - dayOffset);
    const wkKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const wEntry = weeklyMap.get(wkKey) ?? {
      label: wkKey.slice(5),
      income: 0,
      expense: 0,
    };
    if (isIncome) wEntry.income = round2(wEntry.income + amt);
    else wEntry.expense = round2(wEntry.expense + amt);
    weeklyMap.set(wkKey, wEntry);

    // Monthly
    const mKey = txMonth(tx);
    const mEntry = monthlyMap.get(mKey) ?? {
      month: mKey,
      label: formatMonthLabel(mKey),
      income: 0,
      expense: 0,
      savings: 0,
    };
    if (isIncome) mEntry.income = round2(mEntry.income + amt);
    else mEntry.expense = round2(mEntry.expense + amt);
    mEntry.savings = round2(mEntry.income - mEntry.expense);
    monthlyMap.set(mKey, mEntry);

    // Yearly
    const yKey = tx.transactionDate.slice(0, 4);
    const yEntry = yearlyMap.get(yKey) ?? {
      year: yKey,
      income: 0,
      expense: 0,
      savings: 0,
    };
    if (isIncome) yEntry.income = round2(yEntry.income + amt);
    else yEntry.expense = round2(yEntry.expense + amt);
    yEntry.savings = round2(yEntry.income - yEntry.expense);
    yearlyMap.set(yKey, yEntry);

    // Category expense breakdown
    if (!isIncome) {
      const cEntry = categoryMap.get(tx.category) ?? {
        category: tx.category,
        amount: 0,
        count: 0,
        color: CATEGORY_COLORS[tx.category] ?? '#64748B',
      };
      cEntry.amount = round2(cEntry.amount + amt);
      cEntry.count += 1;
      categoryMap.set(tx.category, cEntry);
    }
  }

  return {
    totals: {
      income: round2(totalIncome),
      expense: round2(totalExpense),
      netSavings: round2(totalIncome - totalExpense),
      savingsRate:
        totalIncome > 0
          ? round2(((totalIncome - totalExpense) / totalIncome) * 100)
          : 0,
      transactionCount: filtered.length,
    },
    daily: Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    weekly: Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v),
    monthly: Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month),
    ),
    yearly: Array.from(yearlyMap.values()).sort((a, b) =>
      a.year.localeCompare(b.year),
    ),
    categories: Array.from(categoryMap.values()).sort(
      (a, b) => b.amount - a.amount,
    ),
  };
}

function linearRegression(values: number[]): {
  slope: number;
  intercept: number;
  next: number;
} {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0, next: 0 };
  if (n === 1) return { slope: 0, intercept: values[0], next: values[0] };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;
  const next = Math.max(0, intercept + slope * n);
  return { slope: round2(slope), intercept: round2(intercept), next: round2(next) };
}

function movingAverage(values: number[], windowSize = 3): number {
  if (values.length === 0) return 0;
  const slice = values.slice(-windowSize);
  return round2(slice.reduce((s, v) => s + v, 0) / slice.length);
}

export function computeExpensePredictions(
  currentMonth: string,
  allTx: DbTransaction[],
) {
  // Gather distinct months with transactions up to currentMonth
  const monthBuckets = new Map<
    string,
    { income: number; expense: number; categories: Record<string, number> }
  >();

  for (const tx of allTx) {
    const m = txMonth(tx);
    const bucket = monthBuckets.get(m) ?? {
      income: 0,
      expense: 0,
      categories: {},
    };
    const amt = num(tx.amount);
    if (tx.type === 'income') bucket.income += amt;
    else {
      bucket.expense += amt;
      bucket.categories[tx.category] =
        (bucket.categories[tx.category] ?? 0) + amt;
    }
    monthBuckets.set(m, bucket);
  }

  const sortedMonths = Array.from(monthBuckets.keys()).sort((a, b) =>
    a.localeCompare(b),
  );
  const expenseSeries = sortedMonths.map((m) =>
    round2(monthBuckets.get(m)!.expense),
  );
  const incomeSeries = sortedMonths.map((m) =>
    round2(monthBuckets.get(m)!.income),
  );

  const expReg = linearRegression(expenseSeries);
  const incReg = linearRegression(incomeSeries);
  const expMa3 = movingAverage(expenseSeries, 3);
  const incMa3 = movingAverage(incomeSeries, 3);

  // Blended forecast: 50% linear regression + 50% 3-month moving average
  const nextPredictedExpense =
    sortedMonths.length >= 2
      ? round2(expReg.next * 0.5 + expMa3 * 0.5)
      : expMa3;
  const nextPredictedIncome =
    sortedMonths.length >= 2
      ? round2(incReg.next * 0.5 + incMa3 * 0.5)
      : incMa3;

  const baseMonth =
    sortedMonths.length > 0 ? sortedMonths[sortedMonths.length - 1] : currentMonth;
  const forecastMonth1 = getNextMonth(baseMonth);
  const forecastMonth2 = getNextMonth(forecastMonth1);
  const forecastMonth3 = getNextMonth(forecastMonth2);

  const historicalPoints = sortedMonths.map((m) => ({
    month: m,
    label: formatMonthLabel(m),
    actualExpense: round2(monthBuckets.get(m)!.expense),
    actualIncome: round2(monthBuckets.get(m)!.income),
    predictedExpense: null as number | null,
    predictedIncome: null as number | null,
    isForecast: false,
  }));

  const forecastPoints =
    sortedMonths.length > 0
      ? [forecastMonth1, forecastMonth2, forecastMonth3].map((m, i) => {
          const regExp = Math.max(
            0,
            expReg.intercept + expReg.slope * (sortedMonths.length + i),
          );
          const regInc = Math.max(
            0,
            incReg.intercept + incReg.slope * (sortedMonths.length + i),
          );
          const predExp = round2(regExp * 0.5 + expMa3 * 0.5);
          const predInc = round2(regInc * 0.5 + incMa3 * 0.5);
          return {
            month: m,
            label: formatMonthLabel(m),
            actualExpense: null as number | null,
            actualIncome: null as number | null,
            predictedExpense: predExp,
            predictedIncome: predInc,
            isForecast: true,
          };
        })
      : [];

  // Category-wise forecasts
  const categoryForecasts = EXPENSE_CATEGORIES.map((category) => {
    const vals = sortedMonths.map((m) =>
      round2(monthBuckets.get(m)!.categories[category] ?? 0),
    );
    const total = vals.reduce((s, v) => s + v, 0);
    if (total === 0) return null;
    const reg = linearRegression(vals);
    const ma = movingAverage(vals, 3);
    const predicted =
      sortedMonths.length >= 2 ? round2(reg.next * 0.5 + ma * 0.5) : ma;
    const lastActual = vals[vals.length - 1] ?? 0;
    const changePct =
      lastActual > 0 ? round2(((predicted - lastActual) / lastActual) * 100) : 0;
    return {
      category,
      lastActual,
      movingAverage: ma,
      predictedNext: predicted,
      changePct,
      trendSlope: reg.slope,
      color: CATEGORY_COLORS[category] ?? '#64748B',
    };
  })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.predictedNext - a.predictedNext);

  const trendDirection: 'increasing' | 'decreasing' | 'stable' =
    expReg.slope > 250
      ? 'increasing'
      : expReg.slope < -250
        ? 'decreasing'
        : 'stable';

  return {
    hasEnoughData: sortedMonths.length >= 2,
    monthsAnalyzed: sortedMonths.length,
    methodology:
      'Hybrid forecast combining Ordinary Least Squares linear regression (50%) and 3-month trailing moving average (50%) on historical monthly expenses.',
    nextMonth: forecastMonth1,
    nextMonthLabel: formatMonthLabel(forecastMonth1),
    predictedExpense: nextPredictedExpense,
    predictedIncome: nextPredictedIncome,
    predictedSavings: round2(nextPredictedIncome - nextPredictedExpense),
    movingAverageExpense: expMa3,
    linearSlopePerMonth: expReg.slope,
    trendDirection,
    timeline: [...historicalPoints, ...forecastPoints],
    categoryForecasts,
  };
}

export function buildDeterministicInsights(
  month: string,
  currency: string,
  summary: ReturnType<typeof computeDashboardSummary>,
) {
  const insights: Array<{
    title: string;
    summary: string;
    severity: 'positive' | 'neutral' | 'warning' | 'alert';
    category: string;
    metricLabel: string;
  }> = [];

  if (summary.transactionCount === 0) {
    return insights;
  }

  // Savings rate insight
  if (summary.monthlyIncome > 0) {
    const rate = summary.savingsRate;
    insights.push({
      title:
        rate >= 25
          ? 'Strong monthly savings rate'
          : rate >= 10
            ? 'Steady savings margin'
            : 'Tight monthly savings margin',
      summary: `In ${formatMonthLabel(month)}, your net savings reached ${formatCurrency(summary.netMonthlySavings, currency)} (${rate.toFixed(1)}% of income).`,
      severity: rate >= 20 ? 'positive' : rate >= 5 ? 'neutral' : 'warning',
      category: 'Savings',
      metricLabel: `${rate.toFixed(1)}% savings rate`,
    });
  }

  // Top spending category
  if (summary.categoryBreakdown.length > 0) {
    const top = summary.categoryBreakdown[0];
    insights.push({
      title: `${top.category} is your largest expense`,
      summary: `You spent ${formatCurrency(top.amount, currency)} on ${top.category}, representing ${top.share.toFixed(1)}% of your monthly expenses${top.previousAmount > 0 ? ` (${top.changePct >= 0 ? '+' : ''}${top.changePct.toFixed(1)}% vs. last month)` : ''}.`,
      severity: top.changePct > 20 ? 'warning' : 'neutral',
      category: top.category,
      metricLabel: `${top.share.toFixed(1)}% of spend`,
    });
  }

  // Biggest month-over-month spike
  const spike = summary.categoryBreakdown.find(
    (c) => c.previousAmount > 0 && c.changePct >= 15,
  );
  if (spike) {
    insights.push({
      title: `${spike.category} spending increased`,
      summary: `Your ${spike.category.toLowerCase()} expenses increased by ${spike.changePct.toFixed(1)}% compared to ${formatMonthLabel(getPreviousMonth(month))} (${formatCurrency(spike.previousAmount, currency)} to ${formatCurrency(spike.amount, currency)}).`,
      severity: spike.changePct >= 30 ? 'alert' : 'warning',
      category: spike.category,
      metricLabel: `+${spike.changePct.toFixed(1)}% MoM`,
    });
  }

  // Budget alerts
  for (const b of summary.budgets) {
    if (b.status === 'exceeded') {
      insights.push({
        title: `${b.category} budget exceeded`,
        summary: `Spending of ${formatCurrency(b.spent, currency)} exceeded your ${b.category.toLowerCase()} budget of ${formatCurrency(b.limit, currency)} by ${formatCurrency(Math.abs(b.remaining), currency)}.`,
        severity: 'alert',
        category: b.category,
        metricLabel: `${b.percentage.toFixed(0)}% used`,
      });
    } else if (b.status === 'warning') {
      insights.push({
        title: `${b.category} budget approaching limit`,
        summary: `You have used ${b.percentage.toFixed(0)}% of your ${b.category.toLowerCase()} budget with ${formatCurrency(b.remaining, currency)} remaining.`,
        severity: 'warning',
        category: b.category,
        metricLabel: `${b.percentage.toFixed(0)}% used`,
      });
    }
  }

  // Healthy budget note
  const healthyBudget = summary.budgets.find((b) => b.status === 'on_track');
  if (healthyBudget) {
    insights.push({
      title: `${healthyBudget.category} spending is within budget`,
      summary: `You have spent ${formatCurrency(healthyBudget.spent, currency)} out of your ${formatCurrency(healthyBudget.limit, currency)} ${healthyBudget.category.toLowerCase()} budget (${healthyBudget.percentage.toFixed(0)}% used).`,
      severity: 'positive',
      category: healthyBudget.category,
      metricLabel: `${formatCurrency(healthyBudget.remaining, currency)} left`,
    });
  }

  return insights.slice(0, 6);
}

export function buildFinancialContextForAi(
  month: string,
  currency: string,
  summary: ReturnType<typeof computeDashboardSummary>,
  predictions: ReturnType<typeof computeExpensePredictions>,
  allTx: DbTransaction[],
): string {
  const topCategories = summary.categoryBreakdown
    .map(
      (c) =>
        `- ${c.category}: ${formatCurrency(c.amount, currency)} (${c.share.toFixed(1)}% of spend, previous month: ${formatCurrency(c.previousAmount, currency)}, change: ${c.changePct >= 0 ? '+' : ''}${c.changePct.toFixed(1)}%)`,
    )
    .join('\n');

  const budgetLines = summary.budgets
    .map(
      (b) =>
        `- ${b.category}: spent ${formatCurrency(b.spent, currency)} / limit ${formatCurrency(b.limit, currency)} (${b.percentage.toFixed(1)}%, status: ${b.status})`,
    )
    .join('\n');

  const goalLines = summary.savingsGoals
    .map(
      (g) =>
        `- ${g.title}: saved ${formatCurrency(g.currentAmount, currency)} / target ${formatCurrency(g.targetAmount, currency)} (${g.progress.toFixed(1)}%, due ${g.targetDate})`,
    )
    .join('\n');

  const recentLines = allTx
    .slice(0, 20)
    .map(
      (t) =>
        `- ${t.transactionDate} | ${t.type.toUpperCase()} | ${t.category} | ${t.title} | ${formatCurrency(num(t.amount), currency)}`,
    )
    .join('\n');

  const monthlyHistoryLines = summary.monthlySeries
    .map(
      (m) =>
        `- ${m.label}: Income ${formatCurrency(m.income, currency)}, Expenses ${formatCurrency(m.expense, currency)}, Net Savings ${formatCurrency(m.savings, currency)}`,
    )
    .join('\n');

  return [
    `Active Currency: ${currency}`,
    `Reporting Month: ${formatMonthLabel(month)} (${month})`,
    `Total Account Balance (all-time income minus expenses): ${formatCurrency(summary.totalBalance, currency)}`,
    `Monthly Income: ${formatCurrency(summary.monthlyIncome, currency)} (previous month: ${formatCurrency(summary.prevMonthlyIncome, currency)})`,
    `Monthly Expenses: ${formatCurrency(summary.monthlyExpenses, currency)} (previous month: ${formatCurrency(summary.prevMonthlyExpenses, currency)})`,
    `Monthly Net Savings: ${formatCurrency(summary.netMonthlySavings, currency)} (savings rate: ${summary.savingsRate.toFixed(1)}%)`,
    `Total Transaction Count: ${summary.transactionCount}`,
    '',
    '6-Month History:',
    monthlyHistoryLines || '- No history yet.',
    '',
    `Category Expenses for ${formatMonthLabel(month)}:`,
    topCategories || '- No expenses logged for this month.',
    '',
    'Budgets for Current Month:',
    budgetLines || '- No budgets configured.',
    '',
    'Savings Goals:',
    goalLines || '- No savings goals configured.',
    '',
    'Statistical Expense Forecast (next month):',
    `- Predicted Month: ${predictions.nextMonthLabel}`,
    `- Predicted Expense: ${formatCurrency(predictions.predictedExpense, currency)}`,
    `- Predicted Income: ${formatCurrency(predictions.predictedIncome, currency)}`,
    `- Predicted Net Savings: ${formatCurrency(predictions.predictedSavings, currency)}`,
    `- Trend: ${predictions.trendDirection} (slope ${predictions.linearSlopePerMonth} per month, ${predictions.monthsAnalyzed} months analyzed)`,
    '',
    'Recent 20 Transactions:',
    recentLines || '- No transactions recorded.',
  ].join('\n');
}

export function computeFinanceTrackReport(
  allTx: DbTransaction[],
  startDate?: string,
  endDate?: string,
) {
  const analytics = computeAnalytics(allTx, startDate, endDate);
  const filtered = allTx
    .filter((tx) => {
      if (startDate && tx.transactionDate < startDate) return false;
      if (endDate && tx.transactionDate > endDate) return false;
      return true;
    })
    .sort((a, b) =>
      b.transactionDate.localeCompare(a.transactionDate) || b.id - a.id,
    );

  // Determine effective date span for average daily spend
  let effectiveStart = startDate;
  let effectiveEnd = endDate;
  if (!effectiveStart && filtered.length > 0) {
    effectiveStart = filtered[filtered.length - 1].transactionDate;
  }
  if (!effectiveEnd && filtered.length > 0) {
    effectiveEnd = filtered[0].transactionDate;
  }

  let daysCovered = 1;
  if (effectiveStart && effectiveEnd) {
    const sMs = new Date(`${effectiveStart}T00:00:00`).getTime();
    const eMs = new Date(`${effectiveEnd}T00:00:00`).getTime();
    if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs >= sMs) {
      daysCovered = Math.max(1, Math.round((eMs - sMs) / 86400000) + 1);
    }
  }

  const avgDailyExpense = round2(analytics.totals.expense / daysCovered);
  const avgDailyIncome = round2(analytics.totals.income / daysCovered);

  const categoryBreakdown = analytics.categories.map((c) => ({
    ...c,
    share:
      analytics.totals.expense > 0
        ? round2((c.amount / analytics.totals.expense) * 100)
        : 0,
    incomeShare:
      analytics.totals.income > 0
        ? round2((c.amount / analytics.totals.income) * 100)
        : 0,
  }));

  // Income breakdown by category
  const incomeCatMap = new Map<
    string,
    { category: string; amount: number; count: number; color: string }
  >();
  for (const tx of filtered) {
    if (tx.type !== 'income') continue;
    const amt = num(tx.amount);
    const cur = incomeCatMap.get(tx.category) ?? {
      category: tx.category,
      amount: 0,
      count: 0,
      color: CATEGORY_COLORS[tx.category] ?? '#12B76A',
    };
    cur.amount = round2(cur.amount + amt);
    cur.count += 1;
    incomeCatMap.set(tx.category, cur);
  }
  const incomeCategories = Array.from(incomeCatMap.values())
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({
      ...c,
      share:
        analytics.totals.income > 0
          ? round2((c.amount / analytics.totals.income) * 100)
          : 0,
    }));

  // Cumulative net cashflow trend for the selected date range
  let runningNet = 0;
  const cashflowTrend = analytics.daily.map((d) => {
    runningNet = round2(runningNet + d.income - d.expense);
    return {
      date: d.date,
      label: d.date.slice(5),
      income: d.income,
      expense: d.expense,
      net: round2(d.income - d.expense),
      cumulative: runningNet,
    };
  });

  const topExpenses = filtered
    .filter((t) => t.type === 'expense')
    .sort((a, b) => num(b.amount) - num(a.amount))
    .slice(0, 5)
    .map((t) => ({ ...t, amount: num(t.amount) }));

  return {
    startDate: effectiveStart ?? '',
    endDate: effectiveEnd ?? '',
    daysCovered,
    totals: {
      ...analytics.totals,
      avgDailyExpense,
      avgDailyIncome,
    },
    categories: categoryBreakdown,
    incomeCategories,
    daily: analytics.daily,
    weekly: analytics.weekly,
    monthly: analytics.monthly,
    yearly: analytics.yearly,
    cashflowTrend,
    topExpenses,
    transactions: filtered.map((t) => ({ ...t, amount: num(t.amount) })),
  };
}

export function buildTrackContextForAi(
  currency: string,
  report: ReturnType<typeof computeFinanceTrackReport>,
): string {
  const catLines = report.categories
    .map(
      (c) =>
        `- ${c.category}: ${formatCurrency(c.amount, currency)} (${c.share.toFixed(1)}% of expenses, ${c.count} transactions)`,
    )
    .join('\n');
  const incLines = report.incomeCategories
    .map(
      (c) =>
        `- ${c.category}: ${formatCurrency(c.amount, currency)} (${c.share.toFixed(1)}% of income, ${c.count} transactions)`,
    )
    .join('\n');
  const topExpLines = report.topExpenses
    .map(
      (t) =>
        `- ${t.transactionDate} | ${t.category} | ${t.title} | ${formatCurrency(t.amount, currency)}`,
    )
    .join('\n');

  return [
    `Active Currency: ${currency}`,
    `Tracking Window: ${report.startDate || 'Start'} to ${report.endDate || 'Latest'} (${report.daysCovered} days)`,
    `Total Income: ${formatCurrency(report.totals.income, currency)} (avg ${formatCurrency(report.totals.avgDailyIncome, currency)}/day)`,
    `Total Expenses: ${formatCurrency(report.totals.expense, currency)} (avg ${formatCurrency(report.totals.avgDailyExpense, currency)}/day)`,
    `Net Savings: ${formatCurrency(report.totals.netSavings, currency)} (savings rate: ${report.totals.savingsRate.toFixed(1)}%)`,
    `Total Transactions: ${report.totals.transactionCount}`,
    '',
    'Expense Breakdown by Category (Food, Travel, Shopping, etc.):',
    catLines || '- No expenses recorded in this date range.',
    '',
    'Income Sources:',
    incLines || '- No income recorded in this date range.',
    '',
    'Top 5 Individual Expenses:',
    topExpLines || '- None.',
  ].join('\n');
}
