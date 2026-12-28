import { useEffect, useState } from 'react';
import { Moon, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { api } from '../services/api.ts';
import { CURRENCIES } from '../shared/financeConstants.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export function SettingsPage() {
  const {
    profile,
    refreshProfile,
    theme,
    toggleTheme,
    notify,
    bumpDataVersion,
  } = useApp();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [currency, setCurrency] = useState(profile?.currency ?? 'INR');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setCurrency(profile.currency);
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      notify('error', 'Full name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await api.updateProfile({
        fullName: fullName.trim(),
        currency: currency as 'INR' | 'USD' | 'EUR' | 'GBP',
      });
      await refreshProfile();
      bumpDataVersion();
      notify('success', 'Settings saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await api.seedSampleData();
      notify(
        'success',
        res.insertedTransactions > 0
          ? `Loaded ${res.insertedTransactions} sample transactions.`
          : 'Your account already has transactions. Clear existing data first if you want to reload samples.',
      );
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load sample data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleClear = async () => {
    setClearing(true);
    try {
      await api.clearAllData();
      setClearOpen(false);
      bumpDataVersion();
      notify('info', 'All financial records deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to clear data.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Profile Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
          Account Preferences
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Customize your display name and reporting currency across all charts and reports.
        </p>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email address
            </label>
            <input
              type="email"
              value={profile?.email ?? ''}
              disabled
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] px-3.5 py-2 text-sm text-slate-500 dark:text-slate-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Full name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD' | 'EUR' | 'GBP')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2 text-sm text-[#101828] dark:text-slate-100"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#12B76A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0E9F5B] disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save preferences'}
          </button>
        </form>
      </section>

      {/* Appearance */}
      <section className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div>
          <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Switch between light and dark workspace themes.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </section>

      {/* Data Management */}
      <section className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div>
          <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
            Ledger Data
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Populate a 6-month sample dataset on an empty account or reset all your stored records.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
          >
            {seeding ? 'Loading…' : 'Load sample 6-month ledger'}
          </button>
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F04438]/40 px-4 py-2 text-xs font-medium text-[#F04438] hover:bg-[#F04438]/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear all data</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={clearOpen}
        title="Delete all financial records"
        description="This permanently removes all transactions, budgets, savings goals, AI insights, and chat history from your account."
        confirmLabel="Delete everything"
        loading={clearing}
        onCancel={() => setClearOpen(false)}
        onConfirm={handleClear}
      />
    </div>
  );
}
