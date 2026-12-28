import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api.ts';
import type { TransactionRecord } from '../types/finance.ts';
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  INCOME_CATEGORIES,
} from '../shared/financeConstants.ts';
import { useApp } from '../context/AppContext.tsx';
import { TransactionModal } from '../components/TransactionModal.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export function TransactionsPage() {
  const { currency, dataVersion, bumpDataVersion, notify } = useApp();
  const [rows, setRows] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleting, setDeleting] = useState<TransactionRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTransactions({
        search: search.trim() || undefined,
        type: typeFilter,
        category: categoryFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setRows(res.transactions);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to fetch transactions.');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, categoryFilter, startDate, endDate, notify]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [load, dataVersion]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const r of rows) {
      if (r.type === 'income') income += r.amount;
      else expense += r.amount;
    }
    return { income, expense, net: income - expense };
  }, [rows]);

  const allCategories = ['All', ...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.deleteTransaction(deleting.id);
      notify('success', 'Transaction deleted.');
      setDeleting(null);
      bumpDataVersion();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete transaction.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      await api.downloadCsvReport({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      notify('success', 'CSV report downloaded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header summary & actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Filtered Income</span>
            <p className="font-mono font-semibold tabular-nums text-[#12B76A]">
              {formatCurrency(totals.income, currency)}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Filtered Expenses</span>
            <p className="font-mono font-semibold tabular-nums text-[#F04438]">
              {formatCurrency(totals.expense, currency)}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Net</span>
            <p className="font-mono font-semibold tabular-nums text-[#101828] dark:text-white">
              {formatCurrency(totals.net, currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#101828] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0E9F5B] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>New transaction</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, category, or notes"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] py-2 pl-9 pr-3 text-sm text-[#101828] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#12B76A] focus:outline-none"
          />
        </div>

        <div className="flex rounded-lg bg-slate-100 dark:bg-[#1D2939] p-1 md:col-span-3">
          {(['all', 'income', 'expense'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`flex-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                typeFilter === t
                  ? 'bg-white dark:bg-[#101828] text-[#101828] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-3 py-2 text-sm text-[#101828] dark:text-slate-100 md:col-span-2"
        >
          {allCategories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All categories' : c}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2 md:col-span-3">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-2 py-2 font-mono text-xs tabular-nums text-[#101828] dark:text-slate-100"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-2 py-2 font-mono text-xs tabular-nums text-[#101828] dark:text-slate-100"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#101828] dark:text-slate-100">
              No transactions match your filters
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Adjust your search criteria or record a new transaction.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {tx.transactionDate}
                    </td>
                    <td className="px-5 py-3 font-medium text-[#101828] dark:text-slate-100">
                      {tx.title}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs capitalize text-slate-600 dark:text-slate-300">
                      {tx.type}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {tx.category}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {tx.description || '—'}
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-3 text-right font-mono text-sm font-medium tabular-nums ${
                        tx.type === 'income' ? 'text-[#12B76A]' : 'text-[#F04438]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(tx);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${tx.title}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#101828] dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(tx)}
                          aria-label={`Delete ${tx.title}`}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-[#F04438]/10 hover:text-[#F04438]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TransactionModal
        open={modalOpen}
        editing={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={load}
      />

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete transaction"
        description={
          deleting
            ? `Remove "${deleting.title}" (${formatCurrency(deleting.amount, currency)}) permanently?`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteLoading}
        onCancel={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
