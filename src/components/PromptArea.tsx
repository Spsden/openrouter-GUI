import { useState } from "react";
import { StreamStatus } from "../types";

interface PromptAreaProps {
  status: StreamStatus;
  onSend: (userPrompt: string) => void;
  onAbort: () => void;
  onClear: () => void;
}

export function PromptArea({
  status,
  onSend,
  onAbort,
  onClear,
}: PromptAreaProps) {
  const [prompt, setPrompt] = useState(
    "Write a short, punchy explanation of why Rust's borrow checker is useful, with one code snippet."
  );
  const streaming = status === "streaming";
  const disabled = !prompt.trim();

  const handleSend = () => {
    if (streaming || disabled) return;
    onSend(prompt);
  };

  return (
    <div className="border-t border-ink-700 bg-ink-900/60 px-4 py-3">
      <div className="relative">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Type your user prompt and run the benchmark…"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              handleSend();
            }
          }}
          className="w-full resize-none rounded-lg border border-ink-600 bg-ink-850 px-3 py-2.5 pr-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/40"
        />
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <kbd className="rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ⌘
          </kbd>
          <kbd className="rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ↵
          </kbd>
          <span>to run</span>
          <span className="mx-1 text-slate-700">·</span>
          <span className="font-mono">{prompt.length} chars</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            disabled={streaming}
            className="rounded-md border border-ink-600 bg-ink-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-ink-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear
          </button>

          {streaming ? (
            <button
              type="button"
              onClick={onAbort}
              className="rounded-md border border-red-500/50 bg-red-500/15 px-4 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/25"
            >
              ■ Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={disabled}
              className="rounded-md bg-accent px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              ▶ Run Benchmark
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
