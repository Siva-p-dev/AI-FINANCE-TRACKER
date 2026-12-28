import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.ts';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../shared/financeConstants.ts';

export interface DbUser {
  id: number;
  fullName: string;
  email: string;
  password: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  themePreference: 'light' | 'dark';
  createdAt: string;
  updatedAt: string;
}

export interface DbCategory {
  id: number;
  name: string;
  type: 'income' | 'expense';
  color: string;
  isDefault: boolean;
  userId: number | null;
  createdAt: string;
}

export interface DbTransaction {
  id: number;
  userId: number;
  categoryId: number | null;
  title: string;
  amount: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  transactionDate: string;
  createdAt: string;
}

export interface DbBudget {
  id: number;
  userId: number;
  month: string;
  category: string;
  amount: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbSavingsGoal {
  id: number;
  userId: number;
  title: string;
  targetAmount: string;
  currentAmount: string;
  targetDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbAiInsight {
  id: number;
  userId: number;
  month: string;
  title: string;
  summary: string;
  severity: 'positive' | 'neutral' | 'warning' | 'alert';
  category: string;
  metricLabel: string;
  createdAt: string;
}

export interface DbChatMessage {
  id: number;
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

function wrapDbError(label: string, error: unknown): never {
  console.error(`Database error (${label}):`, error);
  throw new Error('Database query failed. Please try again later.', {
    cause: error,
  });
}

function mapUser(row: RowDataPacket): DbUser {
  return {
    id: Number(row['id']),
    fullName: String(row['full_name'] ?? ''),
    email: String(row['email']),
    password: String(row['password'] ?? ''),
    currency: (row['currency'] as DbUser['currency']) || 'INR',
    themePreference: (row['theme_preference'] as DbUser['themePreference']) || 'light',
    createdAt: String(row['created_at']),
    updatedAt: String(row['updated_at']),
  };
}

function mapTransaction(row: RowDataPacket): DbTransaction {
  return {
    id: Number(row['id']),
    userId: Number(row['user_id']),
    categoryId: row['category_id'] !== null ? Number(row['category_id']) : null,
    title: String(row['title']),
    amount: String(row['amount']),
    type: row['type'] as 'income' | 'expense',
    category: String(row['category']),
    description: String(row['description'] ?? ''),
    transactionDate: String(row['transaction_date']).slice(0, 10),
    createdAt: String(row['created_at']),
  };
}

function mapBudget(row: RowDataPacket): DbBudget {
  return {
    id: Number(row['id']),
    userId: Number(row['user_id']),
    month: String(row['month']),
    category: String(row['category']),
    amount: String(row['amount']),
    createdAt: String(row['created_at']),
    updatedAt: String(row['updated_at']),
  };
}

function mapSavingsGoal(row: RowDataPacket): DbSavingsGoal {
  return {
    id: Number(row['id']),
    userId: Number(row['user_id']),
    title: String(row['title']),
    targetAmount: String(row['target_amount']),
    currentAmount: String(row['current_amount']),
    targetDate: String(row['target_date']).slice(0, 10),
    notes: String(row['notes'] ?? ''),
    createdAt: String(row['created_at']),
    updatedAt: String(row['updated_at']),
  };
}

function mapAiInsight(row: RowDataPacket): DbAiInsight {
  return {
    id: Number(row['id']),
    userId: Number(row['user_id']),
    month: String(row['month']),
    title: String(row['title']),
    summary: String(row['summary']),
    severity: (row['severity'] as DbAiInsight['severity']) || 'neutral',
    category: String(row['category'] ?? 'General'),
    metricLabel: String(row['metric_label'] ?? ''),
    createdAt: String(row['created_at']),
  };
}

function mapChatMessage(row: RowDataPacket): DbChatMessage {
  return {
    id: Number(row['id']),
    userId: Number(row['user_id']),
    role: row['role'] as 'user' | 'assistant',
    content: String(row['content']),
    createdAt: String(row['created_at']),
  };
}

let defaultCategoriesEnsured = false;

export async function ensureDefaultCategories(): Promise<void> {
  if (defaultCategoriesEnsured) return;
  try {
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM categories WHERE is_default = 1 LIMIT 1',
    );

    if (existing.length === 0) {
      const seedRows: Array<[string, string, string]> = [
        ...INCOME_CATEGORIES.map((name): [string, string, string] => [
          name,
          'income',
          CATEGORY_COLORS[name] ?? '#12B76A',
        ]),
        ...EXPENSE_CATEGORIES.map((name): [string, string, string] => [
          name,
          'expense',
          CATEGORY_COLORS[name] ?? '#64748B',
        ]),
      ];

      for (const [name, type, color] of seedRows) {
        await pool.execute(
          'INSERT INTO categories (name, type, color, is_default, user_id) VALUES (?, ?, ?, 1, NULL)',
          [name, type, color],
        );
      }
    }
    defaultCategoriesEnsured = true;
  } catch (error) {
    console.error('Failed to ensure default categories:', error);
  }
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [email.trim()],
    );
    return rows[0] ? mapUser(rows[0]) : null;
  } catch (error) {
    wrapDbError('findUserByEmail', error);
  }
}

export async function findUserById(userId: number): Promise<DbUser | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [userId],
    );
    return rows[0] ? mapUser(rows[0]) : null;
  } catch (error) {
    wrapDbError('findUserById', error);
  }
}

export async function createUser(input: {
  fullName: string;
  email: string;
  passwordHash: string;
}): Promise<DbUser> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
      [input.fullName.trim(), input.email.trim().toLowerCase(), input.passwordHash],
    );
    const created = await findUserById(result.insertId);
    if (!created) throw new Error('User creation failed');
    return created;
  } catch (error) {
    wrapDbError('createUser', error);
  }
}

export async function updateUserProfile(
  userId: number,
  data: { fullName?: string; currency?: string; themePreference?: string },
): Promise<DbUser> {
  try {
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (data.fullName !== undefined) {
      fields.push('full_name = ?');
      values.push(data.fullName.trim());
    }
    if (data.currency !== undefined) {
      fields.push('currency = ?');
      values.push(data.currency);
    }
    if (data.themePreference !== undefined) {
      fields.push('theme_preference = ?');
      values.push(data.themePreference);
    }

    if (fields.length > 0) {
      values.push(userId);
      await pool.execute(
        `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        values,
      );
    }

    const updated = await findUserById(userId);
    if (!updated) throw new Error('User not found');
    return updated;
  } catch (error) {
    wrapDbError('updateUserProfile', error);
  }
}

export async function listCategoriesForUser(userId: number): Promise<DbCategory[]> {
  await ensureDefaultCategories();
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM categories WHERE is_default = 1 OR user_id = ? ORDER BY type ASC, name ASC',
      [userId],
    );
    return rows.map((r) => ({
      id: Number(r['id']),
      name: String(r['name']),
      type: r['type'] as 'income' | 'expense',
      color: String(r['color']),
      isDefault: Boolean(r['is_default']),
      userId: r['user_id'] !== null ? Number(r['user_id']) : null,
      createdAt: String(r['created_at']),
    }));
  } catch (error) {
    wrapDbError('listCategoriesForUser', error);
  }
}

export interface TransactionFilter {
  search?: string;
  type?: 'income' | 'expense';
  category?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export async function listTransactions(
  userId: number,
  filters: TransactionFilter = {},
): Promise<DbTransaction[]> {
  try {
    const conditions: string[] = ['user_id = ?'];
    const params: unknown[] = [userId];

    if (filters.type) {
      conditions.push('type = ?');
      params.push(filters.type);
    }
    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }
    if (filters.startDate) {
      conditions.push('transaction_date >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('transaction_date <= ?');
      params.push(filters.endDate);
    }
    if (filters.search && filters.search.trim().length > 0) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push('(title LIKE ? OR category LIKE ? OR description LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    let sql = `SELECT * FROM transactions WHERE ${conditions.join(' AND ')} ORDER BY transaction_date DESC, id DESC`;
    if (filters.limit && filters.limit > 0) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows.map(mapTransaction);
  } catch (error) {
    wrapDbError('listTransactions', error);
  }
}

export async function createTransaction(
  userId: number,
  input: {
    title: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    description: string;
    transactionDate: string;
  },
): Promise<DbTransaction> {
  try {
    await ensureDefaultCategories();
    const [catRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM categories WHERE name = ? AND type = ? LIMIT 1',
      [input.category, input.type],
    );
    const categoryId = catRows[0] ? Number(catRows[0]['id']) : null;

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO transactions (user_id, category_id, title, amount, type, category, description, transaction_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        categoryId,
        input.title,
        input.amount.toFixed(2),
        input.type,
        input.category,
        input.description,
        input.transactionDate,
      ],
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ? LIMIT 1',
      [result.insertId, userId],
    );
    return mapTransaction(rows[0]);
  } catch (error) {
    wrapDbError('createTransaction', error);
  }
}

export async function updateTransaction(
  userId: number,
  id: number,
  input: {
    title?: string;
    amount?: number;
    type?: 'income' | 'expense';
    category?: string;
    description?: string;
    transactionDate?: string;
  },
): Promise<DbTransaction | null> {
  try {
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (input.title !== undefined) {
      fields.push('title = ?');
      values.push(input.title);
    }
    if (input.amount !== undefined) {
      fields.push('amount = ?');
      values.push(input.amount.toFixed(2));
    }
    if (input.type !== undefined) {
      fields.push('type = ?');
      values.push(input.type);
    }
    if (input.category !== undefined) {
      fields.push('category = ?');
      values.push(input.category);
    }
    if (input.description !== undefined) {
      fields.push('description = ?');
      values.push(input.description);
    }
    if (input.transactionDate !== undefined) {
      fields.push('transaction_date = ?');
      values.push(input.transactionDate);
    }

    if (fields.length > 0) {
      values.push(id, userId);
      await pool.execute(
        `UPDATE transactions SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
        values,
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ? LIMIT 1',
      [id, userId],
    );
    return rows[0] ? mapTransaction(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateTransaction', error);
  }
}

export async function deleteTransaction(userId: number, id: number): Promise<boolean> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM transactions WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return result.affectedRows > 0;
  } catch (error) {
    wrapDbError('deleteTransaction', error);
  }
}

export async function listBudgets(
  userId: number,
  month?: string,
): Promise<DbBudget[]> {
  try {
    const conditions = ['user_id = ?'];
    const params: unknown[] = [userId];
    if (month) {
      conditions.push('month = ?');
      params.push(month);
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM budgets WHERE ${conditions.join(' AND ')} ORDER BY category ASC`,
      params,
    );
    return rows.map(mapBudget);
  } catch (error) {
    wrapDbError('listBudgets', error);
  }
}

export async function upsertBudget(
  userId: number,
  input: { month: string; category: string; amount: number },
): Promise<DbBudget> {
  try {
    await pool.execute(
      `INSERT INTO budgets (user_id, month, category, amount)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE amount = VALUES(amount), updated_at = CURRENT_TIMESTAMP`,
      [userId, input.month, input.category, input.amount.toFixed(2)],
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM budgets WHERE user_id = ? AND month = ? AND category = ? LIMIT 1',
      [userId, input.month, input.category],
    );
    return mapBudget(rows[0]);
  } catch (error) {
    wrapDbError('upsertBudget', error);
  }
}

export async function updateBudget(
  userId: number,
  id: number,
  input: { amount?: number; category?: string; month?: string },
): Promise<DbBudget | null> {
  try {
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (input.amount !== undefined) {
      fields.push('amount = ?');
      values.push(input.amount.toFixed(2));
    }
    if (input.category !== undefined) {
      fields.push('category = ?');
      values.push(input.category);
    }
    if (input.month !== undefined) {
      fields.push('month = ?');
      values.push(input.month);
    }

    if (fields.length > 0) {
      values.push(id, userId);
      await pool.execute(
        `UPDATE budgets SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
        values,
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM budgets WHERE id = ? AND user_id = ? LIMIT 1',
      [id, userId],
    );
    return rows[0] ? mapBudget(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateBudget', error);
  }
}

export async function deleteBudget(userId: number, id: number): Promise<boolean> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM budgets WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return result.affectedRows > 0;
  } catch (error) {
    wrapDbError('deleteBudget', error);
  }
}

export async function listSavingsGoals(userId: number): Promise<DbSavingsGoal[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM savings_goals WHERE user_id = ? ORDER BY target_date ASC, id DESC',
      [userId],
    );
    return rows.map(mapSavingsGoal);
  } catch (error) {
    wrapDbError('listSavingsGoals', error);
  }
}

export async function createSavingsGoal(
  userId: number,
  input: {
    title: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    notes: string;
  },
): Promise<DbSavingsGoal> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO savings_goals (user_id, title, target_amount, current_amount, target_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        input.title,
        input.targetAmount.toFixed(2),
        input.currentAmount.toFixed(2),
        input.targetDate,
        input.notes,
      ],
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM savings_goals WHERE id = ? AND user_id = ? LIMIT 1',
      [result.insertId, userId],
    );
    return mapSavingsGoal(rows[0]);
  } catch (error) {
    wrapDbError('createSavingsGoal', error);
  }
}

export async function updateSavingsGoal(
  userId: number,
  id: number,
  input: {
    title?: string;
    targetAmount?: number;
    currentAmount?: number;
    targetDate?: string;
    notes?: string;
  },
): Promise<DbSavingsGoal | null> {
  try {
    const fields: string[] = [];
    const values: (string | number)[] = [];

    if (input.title !== undefined) {
      fields.push('title = ?');
      values.push(input.title);
    }
    if (input.targetAmount !== undefined) {
      fields.push('target_amount = ?');
      values.push(input.targetAmount.toFixed(2));
    }
    if (input.currentAmount !== undefined) {
      fields.push('current_amount = ?');
      values.push(input.currentAmount.toFixed(2));
    }
    if (input.targetDate !== undefined) {
      fields.push('target_date = ?');
      values.push(input.targetDate);
    }
    if (input.notes !== undefined) {
      fields.push('notes = ?');
      values.push(input.notes);
    }

    if (fields.length > 0) {
      values.push(id, userId);
      await pool.execute(
        `UPDATE savings_goals SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
        values,
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM savings_goals WHERE id = ? AND user_id = ? LIMIT 1',
      [id, userId],
    );
    return rows[0] ? mapSavingsGoal(rows[0]) : null;
  } catch (error) {
    wrapDbError('updateSavingsGoal', error);
  }
}

export async function deleteSavingsGoal(userId: number, id: number): Promise<boolean> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM savings_goals WHERE id = ? AND user_id = ?',
      [id, userId],
    );
    return result.affectedRows > 0;
  } catch (error) {
    wrapDbError('deleteSavingsGoal', error);
  }
}

export async function listAiInsights(
  userId: number,
  month?: string,
): Promise<DbAiInsight[]> {
  try {
    const conditions = ['user_id = ?'];
    const params: unknown[] = [userId];
    if (month) {
      conditions.push('month = ?');
      params.push(month);
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM ai_insights WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC, id DESC`,
      params,
    );
    return rows.map(mapAiInsight);
  } catch (error) {
    wrapDbError('listAiInsights', error);
  }
}

export async function replaceAiInsightsForMonth(
  userId: number,
  month: string,
  items: Array<{
    title: string;
    summary: string;
    severity: 'positive' | 'neutral' | 'warning' | 'alert';
    category: string;
    metricLabel: string;
  }>,
): Promise<DbAiInsight[]> {
  try {
    await pool.execute(
      'DELETE FROM ai_insights WHERE user_id = ? AND month = ?',
      [userId, month],
    );
    if (items.length === 0) return [];
    for (const item of items) {
      await pool.execute(
        `INSERT INTO ai_insights (user_id, month, title, summary, severity, category, metric_label)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          month,
          item.title,
          item.summary,
          item.severity,
          item.category,
          item.metricLabel,
        ],
      );
    }
    return await listAiInsights(userId, month);
  } catch (error) {
    wrapDbError('replaceAiInsightsForMonth', error);
  }
}

export async function listChatHistory(userId: number, limit = 60): Promise<DbChatMessage[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chat_history WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?',
      [userId, limit],
    );
    return rows.map(mapChatMessage).reverse();
  } catch (error) {
    wrapDbError('listChatHistory', error);
  }
}

export async function appendChatMessage(
  userId: number,
  role: 'user' | 'assistant',
  content: string,
): Promise<DbChatMessage> {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)',
      [userId, role, content],
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chat_history WHERE id = ? AND user_id = ? LIMIT 1',
      [result.insertId, userId],
    );
    return mapChatMessage(rows[0]);
  } catch (error) {
    wrapDbError('appendChatMessage', error);
  }
}

export async function clearChatHistory(userId: number): Promise<void> {
  try {
    await pool.execute('DELETE FROM chat_history WHERE user_id = ?', [userId]);
  } catch (error) {
    wrapDbError('clearChatHistory', error);
  }
}

export async function deleteAllUserData(userId: number): Promise<void> {
  try {
    await pool.execute('DELETE FROM transactions WHERE user_id = ?', [userId]);
    await pool.execute('DELETE FROM budgets WHERE user_id = ?', [userId]);
    await pool.execute('DELETE FROM savings_goals WHERE user_id = ?', [userId]);
    await pool.execute('DELETE FROM ai_insights WHERE user_id = ?', [userId]);
    await pool.execute('DELETE FROM chat_history WHERE user_id = ?', [userId]);
  } catch (error) {
    wrapDbError('deleteAllUserData', error);
  }
}

export async function seedSampleDataForUser(
  userId: number,
): Promise<{ insertedTransactions: number }> {
  try {
    await ensureDefaultCategories();
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM transactions WHERE user_id = ? LIMIT 1',
      [userId],
    );
    if (existing.length > 0) {
      return { insertedTransactions: 0 };
    }

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const makeDate = (monthsAgo: number, day: number) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(day, 28));
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    const makeMonth = (monthsAgo: number) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    };

    const rows: Array<{
      title: string;
      amount: string;
      type: 'income' | 'expense';
      category: string;
      description: string;
      transactionDate: string;
    }> = [];

    for (let m = 5; m >= 0; m--) {
      rows.push(
        { title: 'Monthly Salary', amount: '78000.00', type: 'income', category: 'Salary', description: 'Primary employment credit', transactionDate: makeDate(m, 1) },
        { title: 'Apartment Rent', amount: '18500.00', type: 'expense', category: 'Rent', description: 'Monthly lease payment', transactionDate: makeDate(m, 3) },
        { title: 'Electricity & Internet', amount: String((3100 + m * 120).toFixed(2)), type: 'expense', category: 'Bills', description: 'Utility and fiber broadband', transactionDate: makeDate(m, 6) },
        { title: 'Groceries & Dining', amount: String((9200 + (5 - m) * 580).toFixed(2)), type: 'expense', category: 'Food', description: 'Weekly supermarkets and cafés', transactionDate: makeDate(m, 11) },
        { title: 'Metro & Fuel Pass', amount: String((3400 + (m % 3) * 350).toFixed(2)), type: 'expense', category: 'Transportation', description: 'Commute and transit', transactionDate: makeDate(m, 14) },
        { title: 'Online Course & Books', amount: String((m % 2 === 0 ? 2800 : 1600).toFixed(2)), type: 'expense', category: 'Education', description: 'Skill development materials', transactionDate: makeDate(m, 17) },
        { title: 'Pharmacy & Checkup', amount: String((m === 2 ? 4200 : 1200).toFixed(2)), type: 'expense', category: 'Healthcare', description: 'Health essentials', transactionDate: makeDate(m, 19) },
        { title: 'Retail & Apparel', amount: String((4100 + (5 - m) * 650).toFixed(2)), type: 'expense', category: 'Shopping', description: 'Personal shopping', transactionDate: makeDate(m, 22) },
        { title: 'Streaming & Cinema', amount: '1950.00', type: 'expense', category: 'Entertainment', description: 'Monthly entertainment subscriptions', transactionDate: makeDate(m, 24) },
      );
      if (m % 2 === 0) {
        rows.push({
          title: 'UI Consulting Sprint',
          amount: String((14500 + (5 - m) * 1200).toFixed(2)),
          type: 'income',
          category: 'Freelancing',
          description: 'Independent client project',
          transactionDate: makeDate(m, 15),
        });
      }
      if (m === 1 || m === 4) {
        rows.push({
          title: 'Weekend Rail Trip',
          amount: '5800.00',
          type: 'expense',
          category: 'Travel',
          description: 'Train tickets and hotel stay',
          transactionDate: makeDate(m, 26),
        });
      }
      if (m === 0) {
        rows.push({
          title: 'Dividend Distribution',
          amount: '4200.00',
          type: 'income',
          category: 'Investments',
          description: 'Quarterly index fund dividend',
          transactionDate: makeDate(0, Math.max(2, Math.min(now.getDate(), 25))),
        });
      }
    }

    for (const r of rows) {
      await pool.execute(
        `INSERT INTO transactions (user_id, title, amount, type, category, description, transaction_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, r.title, r.amount, r.type, r.category, r.description, r.transactionDate],
      );
    }

    const currentMonth = makeMonth(0);
    const sampleBudgets: Array<[string, string]> = [
      ['Overall', '55000.00'],
      ['Food', '11000.00'],
      ['Shopping', '6500.00'],
      ['Transportation', '5000.00'],
      ['Bills', '4000.00'],
      ['Entertainment', '2500.00'],
    ];
    for (const [category, amount] of sampleBudgets) {
      await pool.execute(
        `INSERT IGNORE INTO budgets (user_id, month, category, amount) VALUES (?, ?, ?, ?)`,
        [userId, currentMonth, category, amount],
      );
    }

    const sampleGoals: Array<[string, string, string, string, string]> = [
      ['Buy a Laptop', '60000.00', '20000.00', `${now.getFullYear() + 1}-06-30`, 'Workstation upgrade for software development'],
      ['Emergency Reserve', '150000.00', '82500.00', `${now.getFullYear() + 1}-12-31`, 'Six months of essential living expenses'],
      ['Annual Family Trip', '45000.00', '31000.00', `${now.getFullYear() + 1}-04-15`, 'Flights and accommodation fund'],
    ];
    for (const [title, targetAmount, currentAmount, targetDate, notes] of sampleGoals) {
      await pool.execute(
        `INSERT INTO savings_goals (user_id, title, target_amount, current_amount, target_date, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, title, targetAmount, currentAmount, targetDate, notes],
      );
    }

    return { insertedTransactions: rows.length };
  } catch (error) {
    wrapDbError('seedSampleDataForUser', error);
  }
}
