export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  themePreference: 'light' | 'dark';
  createdAt: string;
}

export interface TransactionRecord {
  id: number;
  userId: number;
  categoryId: number | null;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  description: string;
  transactionDate: string;
  createdAt: string;
}

export interface BudgetItem {
  id: number;
  month: string;
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'on_track' | 'warning' | 'exceeded';
}

export interface SavingsGoalItem {
  id: number;
  userId: number;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  notes: string;
  progress: number;
  remaining: number;
  createdAt: string;
}

export interface InsightItem {
  id?: number;
  month?: string;
  title: string;
  summary: string;
  severity: 'positive' | 'neutral' | 'warning' | 'alert';
  category: string;
  metricLabel: string;
  createdAt?: string;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  previousAmount: number;
  changePct: number;
  share: number;
  color: string;
}

export interface DashboardSummary {
  month: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  netMonthlySavings: number;
  savingsRate: number;
  totalGoalsSaved: number;
  totalGoalsTarget: number;
  prevMonthlyIncome: number;
  prevMonthlyExpenses: number;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
  transactionCount: number;
  monthlySeries: Array<{
    month: string;
    label: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  categoryBreakdown: CategoryBreakdownItem[];
  weeklySpending: Array<{ label: string; expense: number; income: number }>;
  budgets: BudgetItem[];
  savingsGoals: SavingsGoalItem[];
  recentTransactions: TransactionRecord[];
  insights: InsightItem[];
}

export interface AnalyticsData {
  totals: {
    income: number;
    expense: number;
    netSavings: number;
    savingsRate: number;
    transactionCount: number;
  };
  daily: Array<{ date: string; income: number; expense: number }>;
  weekly: Array<{ label: string; income: number; expense: number }>;
  monthly: Array<{
    month: string;
    label: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  yearly: Array<{
    year: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  categories: Array<{
    category: string;
    amount: number;
    count: number;
    color: string;
  }>;
}

export interface PredictionData {
  hasEnoughData: boolean;
  monthsAnalyzed: number;
  methodology: string;
  nextMonth: string;
  nextMonthLabel: string;
  predictedExpense: number;
  predictedIncome: number;
  predictedSavings: number;
  movingAverageExpense: number;
  linearSlopePerMonth: number;
  trendDirection: 'increasing' | 'decreasing' | 'stable';
  timeline: Array<{
    month: string;
    label: string;
    actualExpense: number | null;
    actualIncome: number | null;
    predictedExpense: number | null;
    predictedIncome: number | null;
    isForecast: boolean;
  }>;
  categoryForecasts: Array<{
    category: string;
    lastActual: number;
    movingAverage: number;
    predictedNext: number;
    changePct: number;
    trendSlope: number;
    color: string;
  }>;
}

export interface ChatMessageItem {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface DateRange {
  startDate: string; // YYYY-MM-DD or '' for all time
  endDate: string; // YYYY-MM-DD or '' for all time
  label: string;
}

export interface FinanceTrackReport {
  startDate: string;
  endDate: string;
  daysCovered: number;
  totals: {
    income: number;
    expense: number;
    netSavings: number;
    savingsRate: number;
    transactionCount: number;
    avgDailyExpense: number;
    avgDailyIncome: number;
  };
  categories: Array<{
    category: string;
    amount: number;
    count: number;
    color: string;
    share: number;
    incomeShare: number;
  }>;
  incomeCategories: Array<{
    category: string;
    amount: number;
    count: number;
    color: string;
    share: number;
  }>;
  daily: Array<{ date: string; income: number; expense: number }>;
  weekly: Array<{ label: string; income: number; expense: number }>;
  monthly: Array<{
    month: string;
    label: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  yearly: Array<{
    year: string;
    income: number;
    expense: number;
    savings: number;
  }>;
  cashflowTrend: Array<{
    date: string;
    label: string;
    income: number;
    expense: number;
    net: number;
    cumulative: number;
  }>;
  topExpenses: TransactionRecord[];
  transactions: TransactionRecord[];
}

export interface TrackAiAnalysis {
  summary: string;
  highlights: Array<{
    category: string;
    finding: string;
    action: string;
  }>;
  savingTip: string;
}
