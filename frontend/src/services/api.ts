import type {
  AnalyticsData,
  BudgetItem,
  ChatMessageItem,
  DashboardSummary,
  FinanceTrackReport,
  InsightItem,
  PredictionData,
  SavingsGoalItem,
  TrackAiAnalysis,
  TransactionRecord,
  UserProfile,
} from '../types/finance.ts';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

let onUnauthorizedHandler: (() => void) | null = null;

export function setOnUnauthorized(handler: () => void) {
  onUnauthorizedHandler = handler;
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (
    res.status === 401 &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/register') &&
    !path.startsWith('/api/auth/profile')
  ) {
    onUnauthorizedHandler?.();
  }

  return res;
}

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      typeof data['error'] === 'string'
        ? data['error']
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const api = {
  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return readJson<{ message: string; user: UserProfile }>(res);
  },

  async login(payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return readJson<{ user: UserProfile }>(res);
  },

  async logout() {
    const res = await apiFetch('/api/auth/logout', { method: 'POST' });
    return readJson<{ loggedOut: boolean }>(res);
  },

  async getProfile() {
    const res = await apiFetch('/api/auth/profile');
    return readJson<{ user: UserProfile }>(res);
  },

  async updateProfile(
    payload: Partial<Pick<UserProfile, 'fullName' | 'currency' | 'themePreference'>>,
  ) {
    const res = await apiFetch('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return readJson<{ user: UserProfile }>(res);
  },

  async getDashboardSummary(month: string) {
    const res = await apiFetch(
      `/api/dashboard/summary?month=${encodeURIComponent(month)}`,
    );
    return readJson<DashboardSummary>(res);
  },

  async getAnalytics(params: { startDate?: string; endDate?: string }) {
    const qs = new URLSearchParams();
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const res = await apiFetch(`/api/dashboard/analytics?${qs.toString()}`);
    return readJson<AnalyticsData>(res);
  },

  async getTransactions(filters: {
    search?: string;
    type?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const qs = new URLSearchParams();
    if (filters.search) qs.set('search', filters.search);
    if (filters.type && filters.type !== 'all') qs.set('type', filters.type);
    if (filters.category && filters.category !== 'All') qs.set('category', filters.category);
    if (filters.startDate) qs.set('startDate', filters.startDate);
    if (filters.endDate) qs.set('endDate', filters.endDate);
    const res = await apiFetch(`/api/transactions?${qs.toString()}`);
    return readJson<{ transactions: TransactionRecord[] }>(res);
  },

  async createTransaction(payload: {
    title: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    description: string;
    transactionDate: string;
  }) {
    const res = await apiFetch('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return readJson<{ transaction: TransactionRecord }>(res);
  },

  async updateTransaction(
    id: number,
    payload: Partial<{
      title: string;
      amount: number;
      type: 'income' | 'expense';
      category: string;
      description: string;
      transactionDate: string;
    }>,
  ) {
    const res = await apiFetch(`/api/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return readJson<{ transaction: TransactionRecord }>(res);
  },

  async deleteTransaction(id: number) {
    const res = await apiFetch(`/api/transactions/${id}`, { method: 'DELETE' });
    return readJson<{ deleted: boolean }>(res);
  },

  async getBudgets(month: string) {
    const res = await apiFetch(`/api/budgets?month=${encodeURIComponent(month)}`);
    return readJson<{ month: string; budgets: BudgetItem[] }>(res);
  },

  async saveBudget(payload: { month: string; category: string; amount: number }) {
    const res = await apiFetch('/api/budgets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return readJson<{ budget: { id: number; amount: number } }>(res);
  },

  async updateBudget(id: number, payload: { amount: number }) {
    const res = await apiFetch(`/api/budgets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return readJson<{ budget: { id: number; amount: number } }>(res);
  },

  async deleteBudget(id: number) {
    const res = await apiFetch(`/api/budgets/${id}`, { method: 'DELETE' });
    return readJson<{ deleted: boolean }>(res);
  },

  async getSavingsGoals() {
    const res = await apiFetch('/api/savings');
    return readJson<{ goals: SavingsGoalItem[] }>(res);
  },

  async createSavingsGoal(payload: {
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    notes: string;
  }) {
    const res = await apiFetch('/api/savings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return readJson<{ goal: SavingsGoalItem }>(res);
  },

  async updateSavingsGoal(
    id: number,
    payload: Partial<{
      title: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      notes: string;
    }>,
  ) {
    const res = await apiFetch(`/api/savings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return readJson<{ goal: SavingsGoalItem }>(res);
  },

  async deleteSavingsGoal(id: number) {
    const res = await apiFetch(`/api/savings/${id}`, { method: 'DELETE' });
    return readJson<{ deleted: boolean }>(res);
  },

  async getChatHistory() {
    const res = await apiFetch('/api/ai/chat');
    return readJson<{ messages: ChatMessageItem[] }>(res);
  },

  async sendChatMessage(message: string, month: string) {
    const res = await apiFetch('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, month }),
    });
    return readJson<{
      userMessage: ChatMessageItem;
      assistantMessage: ChatMessageItem;
      reply: string;
    }>(res);
  },

  async clearChatHistory() {
    const res = await apiFetch('/api/ai/chat', { method: 'DELETE' });
    return readJson<{ cleared: boolean }>(res);
  },

  async getInsights(month: string) {
    const res = await apiFetch(`/api/ai/insights?month=${encodeURIComponent(month)}`);
    return readJson<{
      month: string;
      source: 'gemini' | 'statistical';
      insights: InsightItem[];
      summary: {
        monthlyIncome: number;
        monthlyExpenses: number;
        netMonthlySavings: number;
        savingsRate: number;
        categoryBreakdown: DashboardSummary['categoryBreakdown'];
        budgets: BudgetItem[];
        transactionCount: number;
      };
    }>(res);
  },

  async generateInsights(month: string) {
    const res = await apiFetch('/api/ai/insights/generate', {
      method: 'POST',
      body: JSON.stringify({ month }),
    });
    return readJson<{
      month: string;
      source: 'gemini';
      insights: InsightItem[];
    }>(res);
  },

  async getPredictions(month: string) {
    const res = await apiFetch(`/api/ai/predictions?month=${encodeURIComponent(month)}`);
    return readJson<PredictionData>(res);
  },

  async getMonthlyReport(month: string) {
    const res = await apiFetch(`/api/reports/monthly?month=${encodeURIComponent(month)}`);
    return readJson<DashboardSummary & { monthTransactions: TransactionRecord[] }>(res);
  },

  async getFinanceTrackReport(params: { startDate?: string; endDate?: string }) {
    const qs = new URLSearchParams();
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const res = await apiFetch(`/api/reports/track?${qs.toString()}`);
    return readJson<FinanceTrackReport>(res);
  },

  async analyzeFinanceTrack(params: { startDate?: string; endDate?: string }) {
    const res = await apiFetch('/api/reports/track/analyze', {
      method: 'POST',
      body: JSON.stringify({
        startDate: params.startDate || undefined,
        endDate: params.endDate || undefined,
      }),
    });
    return readJson<{ analysis: TrackAiAnalysis; startDate: string; endDate: string }>(res);
  },

  async downloadCsvReport(params: { startDate?: string; endDate?: string }) {
    const qs = new URLSearchParams();
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    const res = await apiFetch(`/api/reports/export?${qs.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to export CSV report.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finwise-report-${params.startDate || 'all'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  async seedSampleData() {
    const res = await apiFetch('/api/account/seed-sample', { method: 'POST' });
    return readJson<{ insertedTransactions: number }>(res);
  },

  async clearAllData() {
    const res = await apiFetch('/api/account/data', { method: 'DELETE' });
    return readJson<{ cleared: boolean }>(res);
  },
};
