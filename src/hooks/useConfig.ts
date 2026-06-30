import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AppConfig, DEFAULT_CONFIG } from "../types";

const LS_KEY = "openrouter-toy.config";
const CONFIG_FILE = "config.json";

/**
 * Returns true when we are actually running inside a Tauri webview.
 * In that case we delegate persistence to Rust (secure file in the
 * app's config dir). Otherwise we fall back to localStorage so the
 * frontend still works during pure-browser `vite` development.
 */
function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function loadConfig(): Promise<AppConfig> {
  if (isTauri()) {
    try {
      const raw = await invoke<string>("load_config", { fileName: CONFIG_FILE });
      if (raw) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      }
    } catch (err) {
      console.warn("Tauri load_config failed, falling back to localStorage", err);
    }
  }
  try {
    const ls = localStorage.getItem(LS_KEY);
    if (ls) return { ...DEFAULT_CONFIG, ...JSON.parse(ls) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_CONFIG };
}

async function persistConfig(cfg: AppConfig): Promise<void> {
  try {
    if (isTauri()) {
      await invoke("save_config", {
        fileName: CONFIG_FILE,
        payload: JSON.stringify(cfg, null, 2),
      });
    }
  } catch (err) {
    console.warn("Tauri save_config failed", err);
  }
  // Always mirror to localStorage as a cheap cache.
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

export function useConfig() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadConfig().then((c) => {
      if (!cancelled) {
        setConfig(c);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback(
    (patch: Partial<AppConfig>) => {
      setConfig((prev) => {
        const next = { ...prev, ...patch };
        void persistConfig(next);
        return next;
      });
    },
    []
  );

  const replace = useCallback((next: AppConfig) => {
    setConfig(next);
    void persistConfig(next);
  }, []);

  return { config, update, replace, loaded, isTauri: isTauri() };
}
