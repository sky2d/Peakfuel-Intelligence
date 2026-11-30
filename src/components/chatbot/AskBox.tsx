"use client";

import { useState } from "react";
import { Bot, Send, Sparkles, Loader2, ShieldCheck } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  toolCalls?: Array<{ tool: string; args: unknown }>;
  coveragePct?: number;
  reportingDate?: string | null;
}

interface AskBoxProps {
  filters: {
    startDate?: string;
    endDate?: string;
    city?: string;
    storeId?: string;
    keyword?: string;
  };
}

const SUGGESTED_QUESTIONS = [
  "How did we do on protein bar this week?",
  "Which city performed better?",
  "Where did Peakfuel lose organic visibility?",
  "Which products are out of stock?",
  "Are we becoming dependent on sponsored results?",
  "What should I prioritize today?",
];

export function AskBox({ filters }: AskBoxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitQuestion(question: string) {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    setError(null);
    const nextHistory = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          filters,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      setMessages([
        ...nextHistory,
        {
          role: "assistant",
          content: data.answer,
          toolCalls: data.toolCalls,
          coveragePct: data.coveragePct,
          reportingDate: data.reportingDate,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI assistant");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Ask Peakfuel Intelligence</h2>
            <p className="text-xs text-slate-500">
              Grounded answers from verified QuickShelf snapshots only
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Tool-Grounded
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => submitQuestion(q)}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3 text-indigo-500" />
            {q}
          </button>
        ))}
      </div>

      {messages.length > 0 && (
        <div className="mt-4 max-h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={
                m.role === "user"
                  ? "ml-auto max-w-[85%] rounded-lg bg-indigo-600 px-3.5 py-2 text-sm text-white"
                  : "mr-auto max-w-[92%] rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-xs"
              }
            >
              <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
              {m.role === "assistant" && (m.toolCalls?.length || m.coveragePct !== undefined) && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  {m.reportingDate && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5">
                      As of {m.reportingDate}
                    </span>
                  )}
                  {m.coveragePct !== undefined && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                      {m.coveragePct}% coverage
                    </span>
                  )}
                  {m.toolCalls?.map((tc, i) => (
                    <span key={i} className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-indigo-700">
                      {tc.tool}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Querying deterministic analytics...
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about visibility, stockouts, competitors, or data trust..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
    </section>
  );
}
