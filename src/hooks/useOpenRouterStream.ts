import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppConfig,
  ChatMessage,
  INITIAL_METRICS,
  LiveMetrics,
  OpenRouterStreamDelta,
  StreamStatus,
} from "../types";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export interface UseOpenRouterStream {
  output: string;
  metrics: LiveMetrics;
  status: StreamStatus;
  error: string | null;
  /** Final usage object if OpenRouter returned one on the last chunk. */
  finalUsage: OpenRouterStreamDelta["usage"] | null;
  send: (config: AppConfig, userPrompt: string) => Promise<void>;
  abort: () => void;
  reset: () => void;
}

export function useOpenRouterStream(): UseOpenRouterStream {
  const [output, setOutput] = useState("");
  const [metrics, setMetrics] = useState<LiveMetrics>(INITIAL_METRICS);
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [finalUsage, setFinalUsage] =
    useState<OpenRouterStreamDelta["usage"] | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const rafRef = useRef<number | null>(null);

  // --- Mutable accumulators (avoid per-token re-renders) ---
  const outputRef = useRef("");
  const tokenCountRef = useRef(0);
  const sendTimeRef = useRef<number | null>(null);
  const firstTokenTimeRef = useRef<number | null>(null);
  const ttftRef = useRef<number | null>(null);
  const usageRef = useRef<OpenRouterStreamDelta["usage"] | null>(null);
  const lastFlushedOutputRef = useRef("");

  const stopTickLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  /** Flush refs into React state on each animation frame (capped at display Hz). */
  const startTickLoop = useCallback(() => {
    const tick = () => {
      const now = performance.now();
      const ft = firstTokenTimeRef.current;
      const elapsed = ft ? now - ft : 0;
      const total = tokenCountRef.current;
      const tps = ft && elapsed > 0 ? total / (elapsed / 1000) : null;

      setMetrics({
        ttftMs: ttftRef.current,
        tps,
        totalTokens: total,
        elapsedSinceFirstTokenMs: elapsed,
      });

      // Only touch output state when it actually changed (cheap dedupe).
      if (outputRef.current !== lastFlushedOutputRef.current) {
        lastFlushedOutputRef.current = outputRef.current;
        setOutput(outputRef.current);
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const reset = useCallback(() => {
    stopTickLoop();
    abortRef.current = null;
    outputRef.current = "";
    tokenCountRef.current = 0;
    sendTimeRef.current = null;
    firstTokenTimeRef.current = null;
    ttftRef.current = null;
    usageRef.current = null;
    lastFlushedOutputRef.current = "";
    setOutput("");
    setMetrics(INITIAL_METRICS);
    setStatus("idle");
    setError(null);
    setFinalUsage(null);
  }, [stopTickLoop]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    stopTickLoop();
    // Final flush so the UI reflects the latest accumulated text/count.
    lastFlushedOutputRef.current = outputRef.current;
    setOutput(outputRef.current);
    setStatus((s) => (s === "streaming" ? "aborted" : s));
  }, [stopTickLoop]);

  const finish = useCallback(
    (finalStatus: StreamStatus) => {
      stopTickLoop();
      // Snap totalTokens to the authoritative usage count if OpenRouter sent one.
      const usage = usageRef.current;
      if (usage && typeof usage.completion_tokens === "number") {
        tokenCountRef.current = usage.completion_tokens;
      }
      const now = performance.now();
      const ft = firstTokenTimeRef.current;
      const elapsed = ft ? now - ft : 0;
      setMetrics({
        ttftMs: ttftRef.current,
        tps: ft && elapsed > 0 ? tokenCountRef.current / (elapsed / 1000) : null,
        totalTokens: tokenCountRef.current,
        elapsedSinceFirstTokenMs: elapsed,
      });
      lastFlushedOutputRef.current = outputRef.current;
      setOutput(outputRef.current);
      setFinalUsage(usage);
      setStatus(finalStatus);
    },
    [stopTickLoop]
  );

  /** Handle a single decoded SSE data payload. */
  const handlePayload = useCallback((payload: OpenRouterStreamDelta) => {
    // Per-chunk error object.
    if (payload.error) {
      throw new Error(payload.error.message || "OpenRouter stream error");
    }

    if (payload.usage) {
      usageRef.current = payload.usage;
    }

    const choice = payload.choices?.[0];
    const deltaContent = choice?.delta?.content;
    if (typeof deltaContent === "string" && deltaContent.length > 0) {
      // First token → record TTFT.
      if (firstTokenTimeRef.current === null && sendTimeRef.current !== null) {
        firstTokenTimeRef.current = performance.now();
        ttftRef.current = firstTokenTimeRef.current - sendTimeRef.current;
      }
      outputRef.current += deltaContent;
      // 1 chunk ≈ 1 token (heuristic per spec; final usage snaps if present).
      tokenCountRef.current += 1;
    }
  }, []);

  const send = useCallback(
    async (config: AppConfig, userPrompt: string) => {
      if (!config.apiKey.trim()) {
        setError("Missing API key. Add your OpenRouter key in the sidebar.");
        setStatus("error");
        return;
      }
      if (!userPrompt.trim()) {
        setError("User prompt is empty.");
        setStatus("error");
        return;
      }

      // Reset accumulators for a fresh run.
      stopTickLoop();
      outputRef.current = "";
      tokenCountRef.current = 0;
      firstTokenTimeRef.current = null;
      ttftRef.current = null;
      usageRef.current = null;
      lastFlushedOutputRef.current = "";
      setError(null);
      setFinalUsage(null);
      setOutput("");
      setMetrics(INITIAL_METRICS);
      setStatus("streaming");
      sendTimeRef.current = performance.now();

      const controller = new AbortController();
      abortRef.current = controller;

      const messages: ChatMessage[] = [];
      const sys = (config.systemPrompt ?? "").trim();
      if (sys) messages.push({ role: "system", content: sys });
      messages.push({ role: "user", content: userPrompt });

      const body = {
        model: config.model,
        messages,
        temperature: config.temperature,
        top_p: config.topP,
        max_tokens: config.maxTokens,
        stream: true,
        usage: { include: true },
      };

      startTickLoop();

      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey.trim()}`,
            "HTTP-Referer": "https://github.com/openrouter-toy",
            "X-Title": "OpenRouter Toy",
          },
          body: JSON.stringify(body),
        });

        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => "");
          let message = `Request failed (${res.status} ${res.statusText})`;
          if (text) {
            try {
              const j = JSON.parse(text);
              message = j?.error?.message || text;
            } catch {
              message = text;
            }
          }
          throw new Error(message);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // SSE frames are newline-delimited for OpenRouter data lines.
          let newlineIdx: number;
          while ((newlineIdx = buffer.indexOf("\n")) >= 0) {
            let line = buffer.slice(0, newlineIdx);
            buffer = buffer.slice(newlineIdx + 1);
            line = line.replace(/\r$/, "");
            if (line.startsWith("data:")) {
              const data = line.slice(5).trimStart();
              if (data === "[DONE]") {
                finish("done");
                return;
              }
              if (data.length === 0) continue;
              try {
                const payload = JSON.parse(data) as OpenRouterStreamDelta;
                handlePayload(payload);
              } catch {
                // Partial JSON across chunk boundaries — wait for more data.
              }
            }
          }
        }

        // Stream ended without an explicit [DONE].
        finish("done");
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || controller.signal.aborted) {
          finish("aborted");
          return;
        }
        const message =
          err instanceof Error ? err.message : "Unknown streaming error";
        setError(message);
        finish("error");
      }
    },
    [finish, handlePayload, startTickLoop, stopTickLoop]
  );

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopTickLoop();
    };
  }, [stopTickLoop]);

  return { output, metrics, status, error, finalUsage, send, abort, reset };
}
