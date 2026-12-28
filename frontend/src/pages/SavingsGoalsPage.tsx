import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { api } from '../services/api.ts';
import type { SavingsGoalItem } from '../types/finance.ts';
import { formatCurrency } from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export function SavingsGoalsPage() {
  const { currency, dataVersion, bumpDataVersion, notify } = useApp();
  const [goals, setGoals] = useState<SavingsGoalItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoalItem | null>(null);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<SavingsGoalItem | null>(null);

  const [contribGoal, setContribGoal] = useState<SavingsGoalItem | null>(null);
  const [contribDelta, setContribDelta] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getSavingsGoals();
      setGoals(res.goals);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to fetch savings goals.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const openAdd = () => {
    const nextYear = new Date();
    nextYear.setMonth(nextYear.getMonth() + 6);
    setEditing(null);
    setTitle('');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate(nextYear.toISOString().slice(0, 10));
    setNotes('');
    setFormOpen(true);
  };

  const openEdit = (g: SavingsGoalItem) => {
    setEditing(g);
    setTitle(g.title);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setTargetDate(g.targetDate);
    setNotes(g.notes);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tAmt = Number(targetAmount);
    const cAmt = Number(currentAmount);
    if (!title.trim() || !Number.isFinite(tAmt) || tAmt <= 0 || !Number.isFinite(cAmt) || cAmt < 0) {
      notify('error', 'Enter a valid title, positive target amount, and non-negative current savings.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateSavingsGoal(editing.id, {
          title: title.trim(),
          targetAmount: tAmt,
          currentAmount: cAmt,
          targetDate,
          notes: notes.trim(),
        });
        notify('success', 'Savings goal updated.');
      } else {
        await api.createSavingsGoal({
          title: title.trim(),
          targetAmount: tAmt,
          currentAmount: cAmt,
          targetDate,
          notes: notes.trim(),
        });
        notify('success', 'Savings goal created.');
      }
      setFormOpen(false);
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const delta = Number(contribDelta);
    if (!Number.isFinite(delta) || delta <= 0) {
      notify('error', 'Enter a positive contribution amount.');
      return;
    }
    try {
      await api.updateSavingsGoal(contribGoal.id, {
        currentAmount: contribGoal.currentAmount + delta,
      });
      notify('success', `Added ${formatCurrency(delta, currency)} to "${contribGoal.title}".`);
      setContribGoal(null);
      setContribDelta('');
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to update contribution.');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.deleteSavingsGoal(deleting.id);
      notify('success', 'Savings goal deleted.');
      setDeleting(null);
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to delete goal.');
    }
  };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-white">
            Savings Goals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track milestones with target dates, current progress, and remaining balances.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-4 py-2 text-xs font-medium text-white hover:bg-[#0E9F5B] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>New goal</span>
        </button>
      </div>

      {goals.length > 0 && (
        <div className="grid gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Saved</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#12B76A]">
              {formatCurrency(totalSaved, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Combined Targets</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#101828] dark:text-white">
              {formatCurrency(totalTarget, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Completion</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#7F56D9]">
              {overallProgress.toFixed(1)}%
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
            />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <Target className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-[#101828] dark:text-white">
            No savings goals yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a goal like Buy a Laptop or Emergency Reserve to track your savings rate.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0E9F5B]"
          >
            <Plus className="h-4 w-4" />
            <span>Create first goal</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((g) => (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#101828] dark:text-white">
                      {g.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      Target date · {g.targetDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(g)}
                      aria-label={`Edit ${g.title}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#101828] dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(g)}
                      aria-label={`Delete ${g.title}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-[#F04438]/10 hover:text-[#F04438]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {g.notes && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                    {g.notes}
                  </p>
                )}

                <div className="mt-4 flex items-baseline justify-between font-mono text-sm tabular-nums">
                  <span className="font-semibold text-[#101828] dark:text-white">
                    {formatCurrency(g.currentAmount, currency)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    of {formatCurrency(g.targetAmount, currency)}
                  </span>
                </div>

                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      g.progress >= 100 ? 'bg-[#12B76A]' : 'bg-[#7F56D9]'
                    }`}
                    style={{ width: `${Math.min(100, g.progress)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium tabular-nums text-[#7F56D9]">
                    {g.progress.toFixed(2)}%
                  </span>
                  <span className="font-mono tabular-nums">
                    {g.remaining > 0
                      ? `${formatCurrency(g.remaining, currency)} remaining`
                      : 'Goal reached'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setContribGoal(g);
                  setContribDelta('');
                }}
                className="mt-5 w-full rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium text-[#101828] dark:text-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Add funds to goal
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Goal Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#101828] dark:text-white">
                {editing ? 'Edit savings goal' : 'Create savings goal'}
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
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Goal Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Buy a Laptop"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Target Amount
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="60000"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Current Savings
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    placeholder="20000"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target Date
                </label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Purpose or savings plan"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100"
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
                  {saving ? 'Saving…' : 'Save goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Contribution Modal */}
      {contribGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl">
            <h3 className="text-base font-semibold text-[#101828] dark:text-white">
              Add funds to {contribGoal.title}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Current balance: {formatCurrency(contribGoal.currentAmount, currency)}
            </p>
            <form onSubmit={handleAddContribution} className="mt-4 space-y-4">
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={contribDelta}
                onChange={(e) => setContribDelta(e.target.value)}
                placeholder="Amount to add"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 font-mono text-sm tabular-nums text-[#101828] dark:text-slate-100"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContribGoal(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#12B76A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0E9F5B]"
                >
                  Add funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete savings goal"
        description={deleting ? `Delete "${deleting.title}"? This cannot be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
