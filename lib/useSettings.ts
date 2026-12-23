"use client";

import { useCallback, useEffect, useState } from "react";
import type { EditionId } from "./editions";

export type Settings = { edition: EditionId; sounds: boolean; light: boolean };

const KEY = "platine:settings";
const DEFAULTS: Settings = { edition: "champagne", sounds: true, light: true };

export function useSettings() {
  const [settings, setSettings] = useState(DEFAULTS);

  useEffect(() => {
    try {
      setSettings({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") });
    } catch {
      // Réglages illisibles : on garde ceux par défaut.
    }
  }, []);

  const change = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { settings, change };
}
