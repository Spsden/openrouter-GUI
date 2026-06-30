import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { StreamStatus } from "../types";

interface OutputContainerProps {
  output: string;
  status: StreamStatus;
  error: string | null;
  isTauri: boolean;
}

/**
 * Memoized so it only re-renders when the accumulated `output` actually
 * changes — critical for keeping high-TPS streaming smooth.
 */
function OutputContainerBase({
  output,
  status,
  error,
  isTauri,
}: OutputContainerProps) {
  const streaming = status === "streaming";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Output
          </span>
          <StatusPill status={status} />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
          {isTauri ? "tauri runtime" : "web dev runtime"}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {error ? (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 font-mono text-sm text-red-300">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-red-400">
              Error
            </div>
            {error}
          </div>
        ) : output ? (
          <div className="md-body text-slate-200">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {output}
            </ReactMarkdown>
            {streaming ? <span className="stream-caret" /> : null}
          </div>
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: StreamStatus }) {
  const map: Record<
    StreamStatus,
    { label: string; dot: string; text: string }
  > = {
    idle: { label: "Idle", dot: "bg-slate-500", text: "text-slate-400" },
    streaming: {
      label: "Streaming",
      dot: "bg-emerald-400 animate-pulse",
      text: "text-emerald-300",
    },
    done: { label: "Done", dot: "bg-emerald-500", text: "text-emerald-300" },
    aborted: { label: "Aborted", dot: "bg-amber-400", text: "text-amber-300" },
    error: { label: "Error", dot: "bg-red-500", text: "text-red-300" },
  };
  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-ink-800 px-2 py-0.5 text-[10px] font-medium ${s.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center text-slate-600">
      <div className="mb-3 text-4xl opacity-40">◈</div>
      <p className="text-sm font-medium text-slate-500">
        Responses stream here in real time
      </p>
      <p className="mt-1 max-w-xs text-xs text-slate-600">
        Enter your API key on the left, write a prompt, and hit{" "}
        <span className="font-mono text-accent-soft">Run Benchmark</span>.
      </p>
    </div>
  );
}

export const OutputContainer = memo(OutputContainerBase);
