import { LiveMetrics } from "../types";

interface MetricBannerProps {
  metrics: LiveMetrics;
}

interface MetricCellProps {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}

function MetricCell({ label, value, sub, accent }: MetricCellProps) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-mono text-lg font-semibold tabular-nums ${
            accent ? "text-accent-soft" : "text-slate-100"
          }`}
        >
          {value}
        </span>
        {sub ? (
          <span className="font-mono text-[11px] text-slate-500">{sub}</span>
        ) : null}
      </div>
    </div>
  );
}

function formatTps(tps: number | null): string {
  if (tps === null) return "—";
  if (tps >= 100) return tps.toFixed(0);
  return tps.toFixed(1);
}

export function MetricBanner({ metrics }: MetricBannerProps) {
  const { ttftMs, tps, totalTokens, elapsedSinceFirstTokenMs } = metrics;
  const elapsedSec = elapsedSinceFirstTokenMs / 1000;

  return (
    <div className="grid grid-cols-2 divide-x divide-ink-700 border-b border-ink-700 bg-ink-900/60 sm:grid-cols-4">
      <MetricCell
        label="TTFT"
        value={ttftMs !== null ? Math.round(ttftMs).toString() : "—"}
        sub={ttftMs !== null ? "ms" : undefined}
        accent
      />
      <MetricCell
        label="Live TPS"
        value={formatTps(tps)}
        sub={tps !== null ? "tok/s" : undefined}
      />
      <MetricCell
        label="Total Tokens"
        value={totalTokens.toString()}
        sub={totalTokens === 1 ? "token" : "tokens"}
      />
      <MetricCell
        label="Elapsed"
        value={elapsedSinceFirstTokenMs > 0 ? elapsedSec.toFixed(2) : "—"}
        sub={elapsedSinceFirstTokenMs > 0 ? "s" : undefined}
      />
    </div>
  );
}
