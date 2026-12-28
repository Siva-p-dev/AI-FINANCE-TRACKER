import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  getTodayISO,
  INCOME_CATEGORIES,
} from '../shared/financeConstants.ts';
import type { TransactionRecord } from '../types/finance.ts';
import { api } from '../services/api.ts';
import { useApp } from '../context/AppContext.tsx';

interface TransactionModalProps {
  open: boolean;
  editing?: TransactionRecord | null;
  onClose: () => void;
  onSaved?: () => void;
}

export function TransactionModal({
  open,
  editing,
  onClose,
  onSaved,
}: TransactionModalProps) {
  const { notify, bumpDataVersion } = useApp();
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>('Food');
  const [transactionDate, setTransactionDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setType(editing.type);
      setTitle(editing.title);
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setTransactionDate(editing.transactionDate);
      setDescription(editing.description);
    } else {
      setType('expense');
      setTitle('');
      setAmount('');
      setCategory('Food');
      setTransactionDate(getTodayISO());
      setDescription('');
    }
  }, [open, editing]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (next: 'income' | 'expense') => {
    setType(next);
    const list: readonly string[] =
      next === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.includes(category)) {
      setCategory(list[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!title.trim()) {
      setError('Enter a transaction title.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        await api.updateTransaction(editing.id, {
          title: title.trim(),
          amount: parsedAmount,
          type,
          category,
          description: description.trim(),
          transactionDate,
        });
        notify('success', 'Transaction updated.');
      } else {
        await api.createTransaction({
          title: title.trim(),
          amount: parsedAmount,
          type,
          category,
          description: description.trim(),
          transactionDate,
        });
        notify('success', `${type === 'income' ? 'Income' : 'Expense'} added.`);
      }
      bumpDataVersion();
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3
            id="tx-modal-title"
            className="text-lg font-semibold text-[#101828] dark:text-slate-100"
          >
            {editing ? 'Edit transaction' : 'Add transaction'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#1D2939] p-1">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                type === 'expense'
                  ? 'bg-white dark:bg-[#101828] text-[#F04438] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101828] dark:hover:text-white'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                type === 'income'
                  ? 'bg-white dark:bg-[#101828] text-[#12B76A] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101828] dark:hover:text-white'
              }`}
            >
              Income
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'Monthly Salary' : 'Grocery Store'}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#12B76A] focus:outline-none focus:ring-2 focus:ring-[#12B76A]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Amount
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#12B76A] focus:outline-none focus:ring-2 focus:ring-[#12B76A]/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Date
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100 focus:border-[#12B76A] focus:outline-none focus:ring-2 focus:ring-[#12B76A]/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100 focus:border-[#12B76A] focus:outline-none focus:ring-2 focus:ring-[#12B76A]/20"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, merchant details, or reference"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#12B76A] focus:outline-none focus:ring-2 focus:ring-[#12B76A]/20"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#F04438]/30 bg-[#F04438]/5 px-3 py-2 text-xs text-[#F04438]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#12B76A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0E9F5B] disabled:opacity-60 whitespace-nowrap"
            >
              {submitting
                ? 'Saving…'
                : editing
                  ? 'Save changes'
                  : 'Add transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
