import { useCallback } from "react";
import { ConfigSidebar } from "./components/ConfigSidebar";
import { MetricBanner } from "./components/MetricBanner";
import { OutputContainer } from "./components/OutputContainer";
import { PromptArea } from "./components/PromptArea";
import { useConfig } from "./hooks/useConfig";
import { useOpenRouterStream } from "./hooks/useOpenRouterStream";

export default function App() {
  const { config, update, loaded, isTauri } = useConfig();
  const {
    output,
    metrics,
    status,
    error,
    finalUsage,
    send,
    abort,
    reset,
  } = useOpenRouterStream();

  const handleSend = useCallback(
    (userPrompt: string) => {
      void send(config, userPrompt);
    },
    [config, send]
  );

  const handleClear = useCallback(() => {
    reset();
  }, [reset]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-ink-950 font-sans text-slate-200">
      {/* Left: configuration sidebar (~30%) */}
      <div className="flex w-full max-w-[340px] shrink-0 border-r border-ink-700 lg:w-[30%] lg:max-w-[420px]">
        <ConfigSidebar config={config} onChange={update} />
      </div>

      {/* Right: playground & analysis (~70%) */}
      <main className="flex min-w-0 flex-1 flex-col">
        <MetricBanner metrics={metrics} />

        <div className="min-h-0 flex-1">
          {loaded ? (
            <OutputContainer
              output={output}
              status={status}
              error={error}
              isTauri={isTauri}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-600">
              Loading configuration…
            </div>
          )}
        </div>

        {finalUsage ? (
          <div className="border-t border-ink-700 bg-ink-900/80 px-4 py-1.5 font-mono text-[11px] text-slate-500">
            final usage · prompt {finalUsage.prompt_tokens ?? "—"} ·
            completion {finalUsage.completion_tokens ?? "—"} · total{" "}
            {finalUsage.total_tokens ?? "—"}
          </div>
        ) : null}

        <PromptArea
          status={status}
          onSend={handleSend}
          onAbort={abort}
          onClear={handleClear}
        />
      </main>
    </div>
  );
}
