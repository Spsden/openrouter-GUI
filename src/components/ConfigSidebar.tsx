import { useState } from "react";
import { AppConfig } from "../types";

interface ConfigSidebarProps {
  config: AppConfig;
  onChange: (patch: Partial<AppConfig>) => void;
}

function FieldLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {children}
      </label>
      {hint ? (
        <span className="font-mono text-[10px] text-accent-soft">{hint}</span>
      ) : null}
    </div>
  );
}

const commonInput =
  "w-full rounded-md border border-ink-600 bg-ink-850 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/40";

export function ConfigSidebar({ config, onChange }: ConfigSidebarProps) {
  const [showKey, setShowKey] = useState(false);

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto bg-ink-900 px-4 py-4">
      <div className="mb-5">
        <h1 className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <span className="text-accent">◈</span> OpenRouter Toy
        </h1>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Benchmark &amp; test OpenRouter models
        </p>
      </div>

      {/* API key */}
      <section className="mb-5">
        <FieldLabel hint="stored locally">API Key</FieldLabel>
        <div className="relative">
          <input
            type={showKey ? "text" : "password"}
            value={config.apiKey}
            onChange={(e) => onChange({ apiKey: e.target.value })}
            placeholder="sk-or-v1-..."
            spellCheck={false}
            autoComplete="off"
            className={`${commonInput} pr-16 font-mono`}
          />
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-ink-700 hover:text-slate-200"
          >
            {showKey ? "Hide" : "Show"}
          </button>
        </div>
      </section>

      {/* Model */}
      <section className="mb-5">
        <FieldLabel>Model Identifier</FieldLabel>
        <input
          type="text"
          value={config.model}
          onChange={(e) => onChange({ model: e.target.value })}
          placeholder="openrouter/auto"
          spellCheck={false}
          className={`${commonInput} font-mono`}
          list="model-suggestions"
        />
        <datalist id="model-suggestions">
          <option value="openrouter/auto" />
          <option value="anthropic/claude-3.5-sonnet" />
          <option value="openai/gpt-4o-mini" />
          <option value="google/gemini-flash-1.5" />
          <option value="meta-llama/llama-3.1-70b-instruct" />
          <option value="nvidia/nemotron-4-340b-instruct" />
          <option value="deepseek/deepseek-chat" />
          <option value="mistralai/mistral-large" />
        </datalist>
      </section>

      {/* Generation params */}
      <section className="mb-5 space-y-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Parameters
        </h2>

        <div>
          <FieldLabel
            hint={config.temperature.toFixed(2)}
          >
            Temperature
          </FieldLabel>
          <input
            type="range"
            min={0}
            max={2}
            step={0.01}
            value={config.temperature}
            onChange={(e) =>
              onChange({ temperature: parseFloat(e.target.value) })
            }
            className="w-full accent-accent"
          />
        </div>

        <div>
          <FieldLabel hint={config.topP.toFixed(2)}>Top-P</FieldLabel>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={config.topP}
            onChange={(e) => onChange({ topP: parseFloat(e.target.value) })}
            className="w-full accent-accent"
          />
        </div>

        <div>
          <FieldLabel>Max Tokens</FieldLabel>
          <input
            type="number"
            min={1}
            max={128000}
            step={1}
            value={config.maxTokens}
            onChange={(e) =>
              onChange({
                maxTokens: Math.max(1, Math.floor(Number(e.target.value) || 0)),
              })
            }
            className={`${commonInput} font-mono`}
          />
        </div>
      </section>

      <section className="mt-auto pt-4">
        <FieldLabel>System Prompt</FieldLabel>
        <textarea
          value={config.systemPrompt}
          onChange={(e) => onChange({ systemPrompt: e.target.value })}
          rows={4}
          placeholder="You are a helpful assistant"
          className={`${commonInput} resize-none leading-relaxed`}
        />
      </section>
    </aside>
  );
}
