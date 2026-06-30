export interface AppConfig {
  apiKey: string;
  model: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  systemPrompt: string;
}

export const DEFAULT_CONFIG: AppConfig = {
  apiKey: "",
  model: "openrouter/auto",
  temperature: 0.7,
  topP: 1.0,
  maxTokens: 1024,
  systemPrompt: "You are a helpful assistant",
};

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Live, continuously-updated benchmark metrics. */
export interface LiveMetrics {
  /** Time (ms) from send-click to first token received. null until first token. */
  ttftMs: number | null;
  /** Tokens per second, recomputed as chunks arrive. null until first token. */
  tps: number | null;
  /** Running total of generated tokens/chunks. */
  totalTokens: number;
  /** Wall-clock ms elapsed since the first token arrived. */
  elapsedSinceFirstTokenMs: number;
}

export const INITIAL_METRICS: LiveMetrics = {
  ttftMs: null,
  tps: null,
  totalTokens: 0,
  elapsedSinceFirstTokenMs: 0,
};

export type StreamStatus =
  | "idle"
  | "streaming"
  | "done"
  | "error"
  | "aborted";

/** Shape of a single OpenRouter streaming chunk (the fields we care about). */
export interface OpenRouterStreamDelta {
  id?: string;
  model?: string;
  choices?: Array<{
    index?: number;
    delta?: { role?: string; content?: string };
    finish_reason?: string | null;
  }>;
  /** OpenRouter includes usage on the final chunk when requested. */
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: { message: string; code?: number; metadata?: unknown };
}

/** A tick emitted by the metrics timer (rAF or interval) so the UI can refresh. */
export interface MetricsTick {
  tps: number | null;
  elapsedSinceFirstTokenMs: number;
}
