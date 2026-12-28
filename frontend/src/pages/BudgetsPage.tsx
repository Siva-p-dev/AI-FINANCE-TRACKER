import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../services/api.ts';
import type { BudgetItem } from '../types/finance.ts';
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatMonthLabel,
} from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export function BudgetsPage() {
  const { selectedMonth, currency, dataVersion, bumpDataVersion, notify } = useApp();
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetItem | null>(null);
  const [category, setCategory] = useState('Overall');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<BudgetItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBudgets(selectedMonth);
      setBudgets(res.budgets);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to fetch budgets.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const openAdd = () => {
    setEditing(null);
    setCategory('Overall');
    setAmount('');
    setFormOpen(true);
  };

  const openEdit = (b: BudgetItem) => {
    setEditing(b);
    setCategory(b.category);
    setAmount(String(b.limit));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      notify('error', 'Enter a positive budget limit.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateBudget(editing.id, { amount: numAmt });
        notify('success', `${editing.category} budget updated.`);
      } else {
        await api.saveBudget({
          month: selectedMonth,
          category,
          amount: numAmt,
        });
        notify('success', `${category} budget saved for ${formatMonthLabel(selectedMonth)}.`);
      }
      setFormOpen(false);
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.deleteBudget(deleting.id);
      notify('success', `${deleting.category} budget removed.`);
      setDeleting(null);
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete budget.');
    }
  };

  const overall = budgets.find((b) => b.category === 'Overall');
  const categoryBudgets = budgets.filter((b) => b.category !== 'Overall');
  const options = ['Overall', ...EXPENSE_CATEGORIES];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-white">
            Monthly budgets for {formatMonthLabel(selectedMonth)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Progress is calculated live from your expense transactions. Warnings trigger at 80%.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-4 py-2 text-xs font-medium text-white hover:bg-[#0E9F5B] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Set budget</span>
        </button>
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
      ) : budgets.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-sm font-medium text-[#101828] dark:text-white">
            No budgets configured for {formatMonthLabel(selectedMonth)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Set an overall monthly spending cap or category-wise limits to track utilization.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0E9F5B]"
          >
            <Plus className="h-4 w-4" />
            <span>Create first budget</span>
          </button>
        </div>
      ) : (
        <>
          {overall && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Overall Monthly Budget
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#101828] dark:text-white">
                      {formatCurrency(overall.spent, currency)}
                    </span>
                    <span className="font-mono text-sm tabular-nums text-slate-500 dark:text-slate-400">
                      of {formatCurrency(overall.limit, currency)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(overall)}
                    aria-label="Edit overall budget"
                    className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-[#101828] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(overall)}
                    aria-label="Delete overall budget"
                    className="rounded-md p-2 text-slate-400 hover:bg-[#F04438]/10 hover:text-[#F04438]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${
                    overall.status === 'exceeded'
                      ? 'bg-[#F04438]'
                      : overall.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-[#12B76A]'
                  }`}
                  style={{ width: `${Math.min(100, overall.percentage)}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5">
                  {overall.status === 'exceeded' ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-[#F04438]" />
                      <span className="font-medium text-[#F04438]">
                        Budget exceeded by {formatCurrency(Math.abs(overall.remaining), currency)}
                      </span>
                    </>
                  ) : overall.status === 'warning' ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        Alert: {overall.percentage.toFixed(1)}% used — approaching limit
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#12B76A]" />
                      <span className="text-[#12B76A]">
                        On track · {overall.percentage.toFixed(1)}% used
                      </span>
                    </>
                  )}
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {overall.remaining >= 0
                    ? `${formatCurrency(overall.remaining, currency)} remaining`
                    : `${formatCurrency(Math.abs(overall.remaining), currency)} over`}
                </span>
              </div>
            </div>
          )}

          {categoryBudgets.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {categoryBudgets.map((b) => {
                const barColor =
                  b.status === 'exceeded'
                    ? 'bg-[#F04438]'
                    : b.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-[#12B76A]';
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#101828] dark:text-white">
                          {b.category}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {b.status === 'exceeded'
                            ? 'Exceeded limit'
                            : b.status === 'warning'
                              ? '80%+ budget used'
                              : 'Within budget'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          aria-label={`Edit ${b.category} budget`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#101828] dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(b)}
                          aria-label={`Delete ${b.category} budget`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-[#F04438]/10 hover:text-[#F04438]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between font-mono text-sm tabular-nums">
                      <span className="font-semibold text-[#101828] dark:text-white">
                        {formatCurrency(b.spent, currency)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        / {formatCurrency(b.limit, currency)}
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        {b.percentage.toFixed(1)}%
                      </span>
                      <span
                        className={`font-mono tabular-nums ${
                          b.remaining < 0 ? 'text-[#F04438]' : ''
                        }`}
                      >
                        {b.remaining >= 0
                          ? `${formatCurrency(b.remaining, currency)} left`
                          : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add/Edit Budget Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#101828] dark:text-white">
                {editing ? `Edit ${editing.category} budget` : 'Set monthly budget'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {!editing && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100"
                  >
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'Overall' ? 'Overall Monthly Budget' : opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Monthly Limit ({currency})
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="10000"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#12B76A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0E9F5B] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete budget"
        description={
          deleting
            ? `Remove the ${deleting.category} budget for ${formatMonthLabel(selectedMonth)}?`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
