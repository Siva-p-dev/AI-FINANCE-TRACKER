import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { api } from '../services/api.ts';
import type { ChatMessageItem } from '../types/finance.ts';
import { useApp } from '../context/AppContext.tsx';
import { formatMonthLabel } from '../shared/financeConstants.ts';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

const SUGGESTED_QUESTIONS = [
  'How much did I spend this month?',
  'What is my highest spending category?',
  'Compare my expenses with last month.',
  'How much money can I save?',
  'Which category should I reduce?',
  'Am I exceeding my monthly budget?',
  'Give me a summary of my financial condition.',
];

export function AssistantPage() {
  const { selectedMonth, notify } = useApp();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.getChatHistory();
      setMessages(res.messages);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load chat history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [notify]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    try {
      const res = await api.sendChatMessage(trimmed, selectedMonth);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to reach AI assistant.');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = async () => {
    try {
      await api.clearChatHistory();
      setMessages([]);
      setClearOpen(false);
      notify('info', 'Chat history cleared.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to clear chat history.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Panel */}
      <section className="flex h-[calc(100vh-11rem)] min-h-[480px] flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] lg:col-span-8">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#101828] dark:text-white">
              AI Financial Assistant
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grounded in your {formatMonthLabel(selectedMonth)} database ledger
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#F04438] dark:text-slate-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loadingHistory ? (
            <div className="space-y-3">
              <div className="h-12 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="ml-auto h-12 w-1/2 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="h-8 w-8 text-slate-400" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#101828] dark:text-white">
                Ask about your finances
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Responses are generated from your authenticated transactions, budgets,
                savings goals, and expense forecast. No numbers are invented.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#101828] dark:bg-[#12B76A] text-white'
                        : 'border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] text-[#101828] dark:text-slate-100'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    Analyzing your ledger…
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your spending, budgets, or savings…"
            disabled={sending}
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-4 py-2.5 text-sm text-[#101828] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#12B76A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex items-center gap-2 rounded-lg bg-[#12B76A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0E9F5B] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>

      {/* Suggested Prompts */}
      <aside className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 lg:col-span-4">
        <h3 className="font-display text-sm font-semibold text-[#101828] dark:text-white">
          Suggested questions
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Select a prompt to query your actual {formatMonthLabel(selectedMonth)} financial snapshot.
        </p>
        <div className="mt-4 space-y-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(q)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 py-2.5 text-left text-xs font-medium text-[#101828] dark:text-slate-200 transition-colors hover:border-[#12B76A] hover:text-[#12B76A] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </aside>

      <ConfirmModal
        open={clearOpen}
        title="Clear conversation history"
        description="Delete all saved AI assistant messages for your account?"
        confirmLabel="Clear history"
        onCancel={() => setClearOpen(false)}
        onConfirm={handleClear}
      />
    </div>
  );
}
