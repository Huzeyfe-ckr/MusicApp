"use client";

import { useEffect, useRef } from "react";
import type { Track } from "./youtube";

type Entry = { title?: string; artist?: string; plays: number; seconds: number };
type Month = { tracks: Record<string, Entry>; days: Record<string, number> };
export type JournalData = Record<string, Month>; // clé : « 2026-12 »

const KEY = "platine:journal";
const SAVE_EVERY_MS = 5_000;
const COUNTS_AFTER_S = 30; // une écoute compte à partir de 30 secondes
const MAX_GAP_S = 90; // au-delà, l'ordinateur dormait

export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function readJournal(): JournalData {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

function record(track: Track, seconds: number, counted: boolean) {
  const data = readJournal();
  const now = new Date();
  const month = (data[monthKey(now)] ??= { tracks: {}, days: {} });
  const entry = (month.tracks[track.id] ??= { plays: 0, seconds: 0 });
  entry.title = track.title ?? entry.title;
  entry.artist = track.artist ?? entry.artist;
  entry.seconds += seconds;
  if (counted) entry.plays += 1;
  month.days[now.getDate()] = (month.days[now.getDate()] ?? 0) + seconds;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Stockage plein ou bloqué : cette écoute n'est pas gardée.
  }
}

/** Note le temps d'écoute dans le navigateur, rien n'est envoyé ailleurs. */
export function useJournal(track: Track | null, playing: boolean, position: number) {
  const trackRef = useRef(track);
  const session = useRef({ id: "", seconds: 0 });
  useEffect(() => {
    trackRef.current = track;
    // Le même morceau repris au début compte comme une nouvelle écoute.
    if (position < 3 && session.current.seconds >= COUNTS_AFTER_S) session.current.seconds = 0;
  }, [track, position]);

  const id = track?.id;
  useEffect(() => {
    if (!id || !playing) return;
    if (session.current.id !== id) session.current = { id, seconds: 0 };
    let last = Date.now();
    const save = () => {
      const now = Date.now();
      const seconds = Math.min((now - last) / 1000, MAX_GAP_S);
      last = now;
      const before = session.current.seconds;
      session.current.seconds += seconds;
      const known = trackRef.current?.id === id ? trackRef.current : { id };
      record(known, seconds, before < COUNTS_AFTER_S && session.current.seconds >= COUNTS_AFTER_S);
    };
    const timer = setInterval(save, SAVE_EVERY_MS);
    addEventListener("pagehide", save);
    return () => {
      clearInterval(timer);
      removeEventListener("pagehide", save);
      save();
    };
  }, [id, playing]);
}

export function summarize(month: Month | undefined) {
  const tracks = Object.entries(month?.tracks ?? {})
    .map(([id, t]) => ({ id, ...t }))
    .sort((a, b) => b.plays - a.plays || b.seconds - a.seconds);
  const artists = new Map<string, number>();
  for (const t of tracks) if (t.artist) artists.set(t.artist, (artists.get(t.artist) ?? 0) + t.seconds);
  return {
    tracks,
    artists: [...artists].map(([name, seconds]) => ({ name, seconds })).sort((a, b) => b.seconds - a.seconds),
    plays: tracks.reduce((n, t) => n + t.plays, 0),
    seconds: tracks.reduce((n, t) => n + t.seconds, 0),
    days: month?.days ?? {},
  };
}

export function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return seconds > 0 ? "moins d'une minute" : "0 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}
