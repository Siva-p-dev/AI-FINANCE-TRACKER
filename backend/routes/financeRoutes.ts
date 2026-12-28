import { Router } from 'express';
import {
  clearAccountData,
  exportCsvReport,
  getBudgets,
  getCategories,
  getDashboardAnalytics,
  getDashboardSummary,
  getMonthlyReport,
  getSavingsGoals,
  getTrackReport,
  getTransactions,
  postBudget,
  postSavingsGoal,
  postTransaction,
  putBudget,
  putSavingsGoal,
  putTransaction,
  removeBudget,
  removeSavingsGoal,
  removeTransaction,
  seedSampleAccountData,
} from '../controllers/financeController.ts';
import { analyzeTrackReport } from '../controllers/aiController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.use(requireAuth);

// Categories
router.get('/categories', getCategories);

// Transactions
router.get('/transactions', getTransactions);
router.post('/transactions', postTransaction);
router.put('/transactions/:id', putTransaction);
router.delete('/transactions/:id', removeTransaction);

// Dashboard
router.get('/dashboard/summary', getDashboardSummary);
router.get('/dashboard/analytics', getDashboardAnalytics);

// Budgets
router.get('/budgets', getBudgets);
router.post('/budgets', postBudget);
router.put('/budgets/:id', putBudget);
router.delete('/budgets/:id', removeBudget);

// Savings Goals
router.get('/savings', getSavingsGoals);
router.post('/savings', postSavingsGoal);
router.put('/savings/:id', putSavingsGoal);
router.delete('/savings/:id', removeSavingsGoal);

// Reports
router.get('/reports/monthly', getMonthlyReport);
router.get('/reports/track', getTrackReport);
router.post('/reports/track/analyze', analyzeTrackReport);
router.get('/reports/export', exportCsvReport);

// Account utilities
router.post('/account/seed-sample', seedSampleAccountData);
router.delete('/account/data', clearAccountData);

export default router;
