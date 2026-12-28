import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import type { DateRange } from '../types/finance.ts';
import {
  formatRangeLabel,
  getDaysAgoISO,
  getMonthStartISO,
  getTodayISO,
} from '../shared/financeConstants.ts';

interface DateRangePickerProps {
  value: DateRange;
  onChange: (next: DateRange) => void;
  align?: 'left' | 'right';
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DateRangePicker({
  value,
  onChange,
  align = 'right',
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(value.startDate);
  const [draftEnd, setDraftEnd] = useState(value.endDate);
  const [pickingEnd, setPickingEnd] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const initialDate = useMemo(() => {
    const refIso = value.endDate || getTodayISO();
    const [y, m] = refIso.split('-').map(Number);
    return { year: y || new Date().getFullYear(), month: (m || 1) - 1 };
  }, [value.endDate]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);

  useEffect(() => {
    if (open) {
      setDraftStart(value.startDate);
      setDraftEnd(value.endDate);
      setPickingEnd(false);
      setViewYear(initialDate.year);
      setViewMonth(initialDate.month);
    }
  }, [open, value.startDate, value.endDate, initialDate.year, initialDate.month]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toISO(viewYear, viewMonth, d), day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const viewLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const todayISO = getTodayISO();

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleDayClick = (iso: string) => {
    if (!pickingEnd || !draftStart) {
      setDraftStart(iso);
      setDraftEnd(iso);
      setPickingEnd(true);
    } else if (iso < draftStart) {
      setDraftStart(iso);
      setDraftEnd(draftStart);
      setPickingEnd(false);
    } else {
      setDraftEnd(iso);
      setPickingEnd(false);
    }
  };

  const applyPreset = (startDate: string, endDate: string, label?: string) => {
    onChange({
      startDate,
      endDate,
      label: label ?? formatRangeLabel(startDate, endDate),
    });
    setOpen(false);
  };

  const handleApplyCustom = () => {
    let s = draftStart;
    let e = draftEnd;
    if (s && e && s > e) {
      const tmp = s;
      s = e;
      e = tmp;
    }
    onChange({
      startDate: s,
      endDate: e,
      label: formatRangeLabel(s, e),
    });
    setOpen(false);
  };

  const presets = [
    { label: 'Today', run: () => applyPreset(todayISO, todayISO, 'Today') },
    { label: 'Last 7 days', run: () => applyPreset(getDaysAgoISO(6), todayISO, 'Last 7 days') },
    {
      label: 'This month',
      run: () => applyPreset(getMonthStartISO(), todayISO),
    },
    { label: 'Last 30 days', run: () => applyPreset(getDaysAgoISO(29), todayISO, 'Last 30 days') },
    { label: 'Last 90 days', run: () => applyPreset(getDaysAgoISO(89), todayISO, 'Last 90 days') },
    { label: 'All time', run: () => applyPreset('', '', 'All time') },
  ];

  const buttonDisplay = value.label || formatRangeLabel(value.startDate, value.endDate);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Select finance tracking date range"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-1.5 font-mono text-xs font-medium tabular-nums text-[#101828] dark:text-slate-100 transition-colors hover:border-[#12B76A] whitespace-nowrap shrink-0"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#12B76A]" />
        <span className="max-w-[170px] truncate">{buttonDisplay}</span>
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-2 w-[320px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-4 shadow-xl sm:w-[360px] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Quick Presets */}
          <div className="mb-3 flex flex-wrap gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={p.run}
                className="rounded-md bg-slate-100 dark:bg-[#1D2939] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-[#12B76A] hover:text-white whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Month Navigation */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous calendar month"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#101828] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-display text-sm font-semibold text-[#101828] dark:text-white">
              {viewLabel}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next calendar month"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#101828] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-slate-400">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-y-0.5 text-center text-xs">
            {monthCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isStart = draftStart === cell.iso;
              const isEnd = draftEnd === cell.iso;
              const inRange =
                draftStart &&
                draftEnd &&
                cell.iso > draftStart &&
                cell.iso < draftEnd;
              const isToday = cell.iso === todayISO;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleDayClick(cell.iso)}
                  className={`relative mx-auto flex h-8 w-full items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${
                    isStart || isEnd
                      ? 'rounded-md bg-[#12B76A] font-semibold text-white'
                      : inRange
                        ? 'bg-[#12B76A]/15 text-[#101828] dark:text-white'
                        : 'rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  } ${isToday && !isStart && !isEnd ? 'ring-1 ring-inset ring-[#7F56D9]' : ''}`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Exact Date Inputs */}
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                From date
              </label>
              <input
                type="date"
                value={draftStart}
                onChange={(e) => {
                  setDraftStart(e.target.value);
                  setPickingEnd(false);
                }}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-2 py-1.5 font-mono text-[11px] tabular-nums text-[#101828] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                To date
              </label>
              <input
                type="date"
                value={draftEnd}
                onChange={(e) => {
                  setDraftEnd(e.target.value);
                  setPickingEnd(false);
                }}
                className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-2 py-1.5 font-mono text-[11px] tabular-nums text-[#101828] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              {pickingEnd ? 'Pick end date' : 'Select start & end'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyCustom}
                className="rounded-md bg-[#12B76A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0E9F5B]"
              >
                Apply range
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
