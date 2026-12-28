import type { Response } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  createSavingsGoal,
  createTransaction,
  deleteAllUserData,
  deleteBudget,
  deleteSavingsGoal,
  deleteTransaction,
  listAiInsights,
  listBudgets,
  listCategoriesForUser,
  listSavingsGoals,
  listTransactions,
  seedSampleDataForUser,
  updateBudget,
  updateSavingsGoal,
  updateTransaction,
  upsertBudget,
} from '../models/queries.ts';
import {
  buildDeterministicInsights,
  computeAnalytics,
  computeBudgetProgress,
  computeDashboardSummary,
  computeFinanceTrackReport,
} from '../services/financeStats.ts';
import {
  escapeCsvCell,
  EXPENSE_CATEGORIES,
  getCurrentMonth,
  INCOME_CATEGORIES,
} from '../shared/financeConstants.ts';

export const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
export const monthRegex = /^\d{4}-\d{2}$/;

const transactionCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(1000000000),
  type: z.enum(['income', 'expense']),
  category: z.string().trim().min(1, 'Category is required').max(50),
  description: z.string().trim().max(400).optional().default(''),
  transactionDate: z.string().regex(dateRegex, 'Use YYYY-MM-DD date format'),
});

const transactionUpdateSchema = transactionCreateSchema.partial();

const budgetCreateSchema = z.object({
  month: z.string().regex(monthRegex, 'Use YYYY-MM month format'),
  category: z.string().trim().min(1, 'Category is required').max(50),
  amount: z.coerce.number().positive('Budget amount must be positive').max(1000000000),
});

const budgetUpdateSchema = budgetCreateSchema.partial();

const savingsCreateSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(120),
  targetAmount: z.coerce.number().positive('Target amount must be positive').max(1000000000),
  currentAmount: z.coerce.number().min(0, 'Current savings cannot be negative').max(1000000000).default(0),
  targetDate: z.string().regex(dateRegex, 'Use YYYY-MM-DD date format'),
  notes: z.string().trim().max(400).optional().default(''),
});

const savingsUpdateSchema = savingsCreateSchema.partial();

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function handleRouteError(res: Response, label: string, err: unknown) {
  console.error(`${label}:`, err);
  const message =
    err instanceof Error ? err.message : 'An unexpected server error occurred.';
  const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
  res.status(status).json({ error: message });
}

export async function getCategories(req: AuthRequest, res: Response) {
  try {
    const rows = await listCategoriesForUser(req.dbUser!.id);
    res.json({
      categories: rows,
      income: INCOME_CATEGORIES,
      expense: EXPENSE_CATEGORIES,
    });
  } catch (err) {
    handleRouteError(res, 'GET /api/categories', err);
  }
}

export async function getTransactions(req: AuthRequest, res: Response) {
  try {
    const q = req.query;
    const type =
      q['type'] === 'income' || q['type'] === 'expense' ? q['type'] : undefined;
    const search = typeof q['search'] === 'string' ? q['search'] : undefined;
    const category =
      typeof q['category'] === 'string' && q['category'] !== 'All'
        ? q['category']
        : undefined;
    const startDate =
      typeof q['startDate'] === 'string' && dateRegex.test(q['startDate'])
        ? q['startDate']
        : undefined;
    const endDate =
      typeof q['endDate'] === 'string' && dateRegex.test(q['endDate'])
        ? q['endDate']
        : undefined;

    const rows = await listTransactions(req.dbUser!.id, {
      search,
      type,
      category,
      startDate,
      endDate,
    });
    res.json({
      transactions: rows.map((r) => ({ ...r, amount: Number(r.amount) })),
    });
  } catch (err) {
    handleRouteError(res, 'GET /api/transactions', err);
  }
}

export async function postTransaction(req: AuthRequest, res: Response) {
  try {
    const parsed = transactionCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid transaction' });
      return;
    }
    const row = await createTransaction(req.dbUser!.id, parsed.data);
    res.status(201).json({ transaction: { ...row, amount: Number(row.amount) } });
  } catch (err) {
    handleRouteError(res, 'POST /api/transactions', err);
  }
}

export async function putTransaction(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid transaction ID' });
      return;
    }
    const parsed = transactionUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid transaction' });
      return;
    }
    const row = await updateTransaction(req.dbUser!.id, id, parsed.data);
    if (!row) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json({ transaction: { ...row, amount: Number(row.amount) } });
  } catch (err) {
    handleRouteError(res, 'PUT /api/transactions/:id', err);
  }
}

export async function removeTransaction(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid transaction ID' });
      return;
    }
    const deleted = await deleteTransaction(req.dbUser!.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    handleRouteError(res, 'DELETE /api/transactions/:id', err);
  }
}

export async function getDashboardSummary(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.query['month'];
    const month =
      typeof rawMonth === 'string' && monthRegex.test(rawMonth)
        ? rawMonth
        : getCurrentMonth();

    const userId = req.dbUser!.id;
    const [allTx, budgetRows, goals, storedInsights] = await Promise.all([
      listTransactions(userId),
      listBudgets(userId, month),
      listSavingsGoals(userId),
      listAiInsights(userId, month),
    ]);

    const summary = computeDashboardSummary(month, allTx, budgetRows, goals);
    const insights =
      storedInsights.length > 0
        ? storedInsights
        : buildDeterministicInsights(month, req.dbUser!.currency, summary);

    res.json({ ...summary, insights });
  } catch (err) {
    handleRouteError(res, 'GET /api/dashboard/summary', err);
  }
}

export async function getDashboardAnalytics(req: AuthRequest, res: Response) {
  try {
    const startDate =
      typeof req.query['startDate'] === 'string' && dateRegex.test(req.query['startDate'])
        ? req.query['startDate']
        : undefined;
    const endDate =
      typeof req.query['endDate'] === 'string' && dateRegex.test(req.query['endDate'])
        ? req.query['endDate']
        : undefined;

    const allTx = await listTransactions(req.dbUser!.id);
    const analytics = computeAnalytics(allTx, startDate, endDate);
    res.json(analytics);
  } catch (err) {
    handleRouteError(res, 'GET /api/dashboard/analytics', err);
  }
}

export async function getBudgets(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.query['month'];
    const month =
      typeof rawMonth === 'string' && monthRegex.test(rawMonth)
        ? rawMonth
        : getCurrentMonth();
    const userId = req.dbUser!.id;
    const [budgetRows, allTx] = await Promise.all([
      listBudgets(userId, month),
      listTransactions(userId),
    ]);
    const budgetsWithProgress = computeBudgetProgress(month, budgetRows, allTx);
    res.json({ month, budgets: budgetsWithProgress });
  } catch (err) {
    handleRouteError(res, 'GET /api/budgets', err);
  }
}

export async function postBudget(req: AuthRequest, res: Response) {
  try {
    const parsed = budgetCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid budget data' });
      return;
    }
    const row = await upsertBudget(req.dbUser!.id, parsed.data);
    res.status(201).json({ budget: { ...row, amount: Number(row.amount) } });
  } catch (err) {
    handleRouteError(res, 'POST /api/budgets', err);
  }
}

export async function putBudget(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid budget ID' });
      return;
    }
    const parsed = budgetUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid budget data' });
      return;
    }
    const row = await updateBudget(req.dbUser!.id, id, parsed.data);
    if (!row) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }
    res.json({ budget: { ...row, amount: Number(row.amount) } });
  } catch (err) {
    handleRouteError(res, 'PUT /api/budgets/:id', err);
  }
}

export async function removeBudget(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid budget ID' });
      return;
    }
    const deleted = await deleteBudget(req.dbUser!.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    handleRouteError(res, 'DELETE /api/budgets/:id', err);
  }
}

export async function getSavingsGoals(req: AuthRequest, res: Response) {
  try {
    const rows = await listSavingsGoals(req.dbUser!.id);
    const goals = rows.map((g) => {
      const targetAmount = Number(g.targetAmount);
      const currentAmount = Number(g.currentAmount);
      return {
        ...g,
        targetAmount,
        currentAmount,
        progress:
          targetAmount > 0
            ? Math.round(Math.min(100, (currentAmount / targetAmount) * 100) * 100) / 100
            : 0,
        remaining: Math.max(0, Math.round((targetAmount - currentAmount) * 100) / 100),
      };
    });
    res.json({ goals });
  } catch (err) {
    handleRouteError(res, 'GET /api/savings', err);
  }
}

export async function postSavingsGoal(req: AuthRequest, res: Response) {
  try {
    const parsed = savingsCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid savings goal' });
      return;
    }
    const row = await createSavingsGoal(req.dbUser!.id, parsed.data);
    res.status(201).json({
      goal: {
        ...row,
        targetAmount: Number(row.targetAmount),
        currentAmount: Number(row.currentAmount),
      },
    });
  } catch (err) {
    handleRouteError(res, 'POST /api/savings', err);
  }
}

export async function putSavingsGoal(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid savings goal ID' });
      return;
    }
    const parsed = savingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid savings goal' });
      return;
    }
    const row = await updateSavingsGoal(req.dbUser!.id, id, parsed.data);
    if (!row) {
      res.status(404).json({ error: 'Savings goal not found' });
      return;
    }
    res.json({
      goal: {
        ...row,
        targetAmount: Number(row.targetAmount),
        currentAmount: Number(row.currentAmount),
      },
    });
  } catch (err) {
    handleRouteError(res, 'PUT /api/savings/:id', err);
  }
}

export async function removeSavingsGoal(req: AuthRequest, res: Response) {
  try {
    const id = parseId(String(req.params['id'] ?? ''));
    if (!id) {
      res.status(400).json({ error: 'Invalid savings goal ID' });
      return;
    }
    const deleted = await deleteSavingsGoal(req.dbUser!.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Savings goal not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    handleRouteError(res, 'DELETE /api/savings/:id', err);
  }
}

export async function getMonthlyReport(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.query['month'];
    const month =
      typeof rawMonth === 'string' && monthRegex.test(rawMonth)
        ? rawMonth
        : getCurrentMonth();
    const userId = req.dbUser!.id;
    const [allTx, budgetRows, goals] = await Promise.all([
      listTransactions(userId),
      listBudgets(userId, month),
      listSavingsGoals(userId),
    ]);
    const summary = computeDashboardSummary(month, allTx, budgetRows, goals);
    const monthTransactions = allTx
      .filter((t) => t.transactionDate.startsWith(month))
      .map((t) => ({ ...t, amount: Number(t.amount) }));
    res.json({ ...summary, monthTransactions });
  } catch (err) {
    handleRouteError(res, 'GET /api/reports/monthly', err);
  }
}

export async function getTrackReport(req: AuthRequest, res: Response) {
  try {
    const startDate =
      typeof req.query['startDate'] === 'string' && dateRegex.test(req.query['startDate'])
        ? req.query['startDate']
        : undefined;
    const endDate =
      typeof req.query['endDate'] === 'string' && dateRegex.test(req.query['endDate'])
        ? req.query['endDate']
        : undefined;

    const allTx = await listTransactions(req.dbUser!.id);
    const report = computeFinanceTrackReport(allTx, startDate, endDate);
    res.json(report);
  } catch (err) {
    handleRouteError(res, 'GET /api/reports/track', err);
  }
}

export async function exportCsvReport(req: AuthRequest, res: Response) {
  try {
    const startDate =
      typeof req.query['startDate'] === 'string' && dateRegex.test(req.query['startDate'])
        ? req.query['startDate']
        : undefined;
    const endDate =
      typeof req.query['endDate'] === 'string' && dateRegex.test(req.query['endDate'])
        ? req.query['endDate']
        : undefined;

    const rows = await listTransactions(req.dbUser!.id, { startDate, endDate });
    const header = [
      'ID',
      'Date',
      'Title',
      'Type',
      'Category',
      'Amount',
      'Description',
    ].join(',');
    const lines = rows.map((r) =>
      [
        escapeCsvCell(r.id),
        escapeCsvCell(r.transactionDate),
        escapeCsvCell(r.title),
        escapeCsvCell(r.type),
        escapeCsvCell(r.category),
        escapeCsvCell(Number(r.amount).toFixed(2)),
        escapeCsvCell(r.description),
      ].join(','),
    );
    const csv = [header, ...lines].join('\n');
    const filename = `finwise-report-${startDate ?? 'all'}-to-${endDate ?? 'latest'}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    handleRouteError(res, 'GET /api/reports/export', err);
  }
}

export async function seedSampleAccountData(req: AuthRequest, res: Response) {
  try {
    const result = await seedSampleDataForUser(req.dbUser!.id);
    res.json(result);
  } catch (err) {
    handleRouteError(res, 'POST /api/account/seed-sample', err);
  }
}

export async function clearAccountData(req: AuthRequest, res: Response) {
  try {
    await deleteAllUserData(req.dbUser!.id);
    res.json({ cleared: true });
  } catch (err) {
    handleRouteError(res, 'DELETE /api/account/data', err);
  }
}
