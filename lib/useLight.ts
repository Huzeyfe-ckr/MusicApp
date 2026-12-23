"use client";

import { useEffect, useState } from "react";

// Heure, teinte multipliée sur l'image, force de la lampe (0 à 1).
const KEYS: [number, [number, number, number], number][] = [
  [0, [188, 172, 164], 0.2],
  [6, [206, 202, 210], 0.06],
  [8, [244, 246, 252], 0],
  [13, [255, 255, 255], 0],
  [17, [255, 246, 232], 0.04],
  [20, [236, 214, 194], 0.15],
  [24, [188, 172, 164], 0.2],
];

export type Light = { tint: string; lamp: number };

export function lightAt(hour: number): Light {
  const next = Math.max(1, KEYS.findIndex(([h]) => h >= hour));
  const [h0, c0, l0] = KEYS[next - 1];
  const [h1, c1, l1] = KEYS[next];
  const t = (hour - h0) / (h1 - h0);
  const mix = (a: number, b: number) => a + (b - a) * t;
  return { tint: `rgb(${c0.map((c, i) => Math.round(mix(c, c1[i]))).join(" ")})`, lamp: mix(l0, l1) };
}

/** Lumière de la pièce selon l'heure : claire en journée, dorée en fin d'après-midi, lampe allumée la nuit. */
export function useLight(enabled: boolean): Light | null {
  const [light, setLight] = useState<Light | null>(null);
  useEffect(() => {
    if (!enabled) return setLight(null);
    const refresh = () => {
      const now = new Date();
      setLight(lightAt(now.getHours() + now.getMinutes() / 60));
    };
    refresh();
    const timer = setInterval(refresh, 5 * 60_000);
    return () => clearInterval(timer);
  }, [enabled]);
  return light;
}
