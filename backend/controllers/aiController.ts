import type { Response } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  appendChatMessage,
  clearChatHistory,
  listAiInsights,
  listBudgets,
  listChatHistory,
  listSavingsGoals,
  listTransactions,
  replaceAiInsightsForMonth,
} from '../models/queries.ts';
import {
  buildDeterministicInsights,
  buildFinancialContextForAi,
  buildTrackContextForAi,
  computeDashboardSummary,
  computeExpensePredictions,
  computeFinanceTrackReport,
} from '../services/financeStats.ts';
import {
  generateAiSpendingInsights,
  generateFinanceTrackAnalysis,
  generateFinancialChatReply,
} from '../services/geminiService.ts';
import { getCurrentMonth } from '../shared/financeConstants.ts';
import { dateRegex, handleRouteError, monthRegex } from './financeController.ts';

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1000),
  month: z.string().regex(monthRegex).optional(),
});

export async function getChat(req: AuthRequest, res: Response) {
  try {
    const history = await listChatHistory(req.dbUser!.id);
    res.json({ messages: history });
  } catch (err) {
    handleRouteError(res, 'GET /api/ai/chat', err);
  }
}

export async function postChat(req: AuthRequest, res: Response) {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid chat prompt' });
      return;
    }
    const userId = req.dbUser!.id;
    const month = parsed.data.month ?? getCurrentMonth();

    const [allTx, budgetRows, goals, history] = await Promise.all([
      listTransactions(userId),
      listBudgets(userId, month),
      listSavingsGoals(userId),
      listChatHistory(userId, 16),
    ]);

    const summary = computeDashboardSummary(month, allTx, budgetRows, goals);
    const predictions = computeExpensePredictions(month, allTx);
    const financialContext = buildFinancialContextForAi(
      month,
      req.dbUser!.currency,
      summary,
      predictions,
      allTx,
    );

    const reply = await generateFinancialChatReply({
      question: parsed.data.message,
      financialContext,
      recentHistory: history.map((h) => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        content: h.content,
      })),
    });

    const userMsg = await appendChatMessage(userId, 'user', parsed.data.message);
    const assistantMsg = await appendChatMessage(userId, 'assistant', reply);

    res.json({ userMessage: userMsg, assistantMessage: assistantMsg, reply });
  } catch (err) {
    handleRouteError(res, 'POST /api/ai/chat', err);
  }
}

export async function deleteChat(req: AuthRequest, res: Response) {
  try {
    await clearChatHistory(req.dbUser!.id);
    res.json({ cleared: true });
  } catch (err) {
    handleRouteError(res, 'DELETE /api/ai/chat', err);
  }
}

export async function getInsights(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.query['month'];
    const month =
      typeof rawMonth === 'string' && monthRegex.test(rawMonth)
        ? rawMonth
        : getCurrentMonth();
    const userId = req.dbUser!.id;
    const [allTx, budgetRows, goals, stored] = await Promise.all([
      listTransactions(userId),
      listBudgets(userId, month),
      listSavingsGoals(userId),
      listAiInsights(userId, month),
    ]);
    const summary = computeDashboardSummary(month, allTx, budgetRows, goals);
    const fallback = buildDeterministicInsights(month, req.dbUser!.currency, summary);

    res.json({
      month,
      source: stored.length > 0 ? 'gemini' : 'statistical',
      insights: stored.length > 0 ? stored : fallback,
      summary: {
        monthlyIncome: summary.monthlyIncome,
        monthlyExpenses: summary.monthlyExpenses,
        netMonthlySavings: summary.netMonthlySavings,
        savingsRate: summary.savingsRate,
        categoryBreakdown: summary.categoryBreakdown,
        budgets: summary.budgets,
        transactionCount: summary.transactionCount,
      },
    });
  } catch (err) {
    handleRouteError(res, 'GET /api/ai/insights', err);
  }
}

export async function generateInsights(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.body?.month;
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
    if (allTx.length === 0) {
      res.status(400).json({
        error: 'Add at least one transaction before generating AI financial insights.',
      });
      return;
    }

    const summary = computeDashboardSummary(month, allTx, budgetRows, goals);
    const predictions = computeExpensePredictions(month, allTx);
    const context = buildFinancialContextForAi(
      month,
      req.dbUser!.currency,
      summary,
      predictions,
      allTx,
    );

    const generated = await generateAiSpendingInsights(context);
    const saved = await replaceAiInsightsForMonth(userId, month, generated);
    res.json({ month, source: 'gemini', insights: saved });
  } catch (err) {
    handleRouteError(res, 'POST /api/ai/insights/generate', err);
  }
}

export async function getPredictions(req: AuthRequest, res: Response) {
  try {
    const rawMonth = req.query['month'];
    const month =
      typeof rawMonth === 'string' && monthRegex.test(rawMonth)
        ? rawMonth
        : getCurrentMonth();
    const allTx = await listTransactions(req.dbUser!.id);
    const predictions = computeExpensePredictions(month, allTx);
    res.json(predictions);
  } catch (err) {
    handleRouteError(res, 'GET /api/ai/predictions', err);
  }
}

export async function analyzeTrackReport(req: AuthRequest, res: Response) {
  try {
    const startDate =
      typeof req.body?.startDate === 'string' && dateRegex.test(req.body.startDate)
        ? req.body.startDate
        : undefined;
    const endDate =
      typeof req.body?.endDate === 'string' && dateRegex.test(req.body.endDate)
        ? req.body.endDate
        : undefined;

    const allTx = await listTransactions(req.dbUser!.id);
    const report = computeFinanceTrackReport(allTx, startDate, endDate);
    if (report.totals.transactionCount === 0) {
      res.status(400).json({
        error: 'No transactions found in the selected calendar date range to analyze.',
      });
      return;
    }

    const context = buildTrackContextForAi(req.dbUser!.currency, report);
    const analysis = await generateFinanceTrackAnalysis(context);
    res.json({ analysis, startDate: report.startDate, endDate: report.endDate });
  } catch (err) {
    handleRouteError(res, 'POST /api/reports/track/analyze', err);
  }
}
