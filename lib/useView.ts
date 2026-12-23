"use client";

import { useCallback, useEffect, useState } from "react";

export type View = "full" | "deck" | "shelf" | "journal" | "card";

const KEY = "platine:view";

/** Affichage choisi. Seules la vue complète et la vue platine sont gardées d'une visite à l'autre. */
export function useView() {
  const [view, setView] = useState<View>("full");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(KEY)?.startsWith("deck")) setView("deck");
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, view === "deck" ? "deck" : "full");
  }, [loaded, view]);

  const toggleView = useCallback(() => setView((v) => (v === "deck" ? "full" : "deck")), []);
  return { view, setView, toggleView };
}

/** Vrai après quelques secondes sans mouvement, pour effacer les réglages de la vue platine. */
export function useIdle(enabled: boolean, delay = 3500): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), delay);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    events.forEach((e) => addEventListener(e, wake));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => removeEventListener(e, wake));
      setIdle(false);
    };
  }, [enabled, delay]);
  return idle;
}
