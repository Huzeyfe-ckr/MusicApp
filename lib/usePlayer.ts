"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPlaylist } from "./playlistApi";
import {
  fetchTrackInfo, loadYouTubeApi, parseLink, STATE, type Track, type YTPlayer,
} from "./youtube";

const STORAGE_KEY = "platine:v1";
const API_KEY_STORAGE = "platine:youtube-key";
// Listes automatiques (titres aimés, vidéos aimées, à regarder plus tard) : même adresse pour tous les comptes.
const PRIVATE_LISTS = ["LM", "LL", "WL"];
const IMPORT_TIMEOUT_MS = 8_000;

type Saved = { tracks: Track[]; index: number; volume: number };

function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return Array.isArray(saved?.tracks) ? saved : null;
  } catch {
    return null;
  }
}

export function usePlayer() {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const importRef = useRef<{ timer: number } | null>(null);
  const failuresRef = useRef(0);
  const tracksRef = useRef<Track[]>([]);
  const indexRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [tracks, setTracksState] = useState<Track[]>([]);
  const [index, setIndexState] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [importing, setImporting] = useState(false);
  const [apiKey, setApiKeyState] = useState("");
  const [needsKey, setNeedsKey] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState(80);
  const [time, setTime] = useState({ current: 0, duration: 0 });

  const setTracks = useCallback((next: Track[]) => {
    tracksRef.current = next;
    setTracksState(next);
  }, []);
  const setIndex = useCallback((next: number) => {
    indexRef.current = next;
    setIndexState(next);
  }, []);

  const play = useCallback((i: number) => {
    const track = tracksRef.current[i];
    if (!track) return;
    setIndex(i);
    setTime({ current: 0, duration: 0 });
    playerRef.current?.loadVideoById(track.id);
  }, [setIndex]);

  const step = useCallback((delta: number) => {
    const count = tracksRef.current.length;
    if (count) play((indexRef.current + delta + count) % count);
  }, [play]);

  const startPlaylist = useCallback((next: Track[]) => {
    failuresRef.current = 0;
    setTracks(next);
    play(0);
  }, [play, setTracks]);

  // Import sans clé : le lecteur YouTube donne la liste, sauf si le premier titre interdit la lecture externe.
  const finishImport = useCallback((ids: string[] | null) => {
    if (!importRef.current) return;
    clearTimeout(importRef.current.timer);
    importRef.current = null;
    setImporting(false);
    if (!ids?.length) {
      setNeedsKey(true);
      setMessage("YouTube bloque l'import de cette playlist sans clé. Ajoute ta clé YouTube gratuite ci-dessous, puis réessaie.");
      return;
    }
    startPlaylist([...new Set(ids)].map((id) => ({ id })));
  }, [startPlaylist]);

  // Les gestionnaires du lecteur YouTube sont fixés à sa création : ils passent par cette référence.
  const handlers = useRef({ onState: (_: number) => {}, onError: (_: number) => {} });
  useEffect(() => {
    handlers.current = {
      onState(state) {
        if (importRef.current) {
          if (state === STATE.CUED) finishImport(playerRef.current?.getPlaylist() ?? null);
          return;
        }
        if (state === STATE.PLAYING) {
          failuresRef.current = 0;
          setMessage((m) => (m?.startsWith("Import réussi") ? m : null));
        }
        if (state !== STATE.BUFFERING) setPlaying(state === STATE.PLAYING);
        if (state === STATE.ENDED) {
          if (indexRef.current < tracksRef.current.length - 1) step(1);
        }
      },
      onError(code) {
        if (importRef.current) return finishImport(null);
        setPlaying(false);
        if (code === 153) {
          setMessage("YouTube refuse la lecture depuis cette adresse. Ouvre l'app depuis un site web, pas comme un fichier.");
          return;
        }
        failuresRef.current += 1;
        if (failuresRef.current < Math.min(tracksRef.current.length, 5)) {
          setMessage("Ce morceau n'est pas lisible hors de YouTube. On passe au suivant.");
          step(1);
        } else {
          setMessage("Ce morceau n'est pas lisible hors de YouTube.");
        }
      },
    };
  }, [finishImport, step]);

  useEffect(() => {
    setApiKeyState(localStorage.getItem(API_KEY_STORAGE) ?? "");
    const saved = readSaved();
    if (saved) {
      setTracks(saved.tracks);
      setIndex(Math.min(saved.index ?? 0, Math.max(0, saved.tracks.length - 1)));
      setVolumeState(saved.volume ?? 80);
    }

    let cancelled = false;
    let player: YTPlayer | undefined;
    const mount = mountRef.current!;
    const target = document.createElement("div");
    mount.append(target);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player = new YT.Player(target, {
          width: "100%",
          height: "100%",
          playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => {
              if (cancelled) return;
              playerRef.current = player!;
              player!.setVolume(saved?.volume ?? 80);
              const track = tracksRef.current[indexRef.current];
              if (track) player!.cueVideoById(track.id);
              setReady(true);
            },
            onStateChange: (e) => handlers.current.onState(e.data),
            onError: (e) => handlers.current.onError(e.data),
          },
        });
      })
      .catch((e: Error) => !cancelled && setMessage(e.message));

    return () => {
      cancelled = true;
      if (importRef.current) clearTimeout(importRef.current.timer);
      importRef.current = null;
      player?.destroy?.();
      playerRef.current = null;
      mount.replaceChildren();
    };
  }, [setIndex, setTracks]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tracks, index, volume }));
    } catch {
      // Stockage plein ou bloqué : la lecture continue, la liste n'est juste pas gardée.
    }
  }, [ready, tracks, index, volume]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const p = playerRef.current;
      if (p) setTime({ current: p.getCurrentTime(), duration: p.getDuration() });
    }, 250);
    return () => clearInterval(timer);
  }, [playing]);

  // Titres manquants, quelques-uns à la fois.
  const idsKey = tracks.map((t) => t.id).join();
  useEffect(() => {
    let stop = false;
    const queue = tracksRef.current.filter((t) => !t.title).map((t) => t.id);
    const worker = async () => {
      for (let id = queue.shift(); id && !stop; id = queue.shift()) {
        const info = await fetchTrackInfo(id).catch(() => null);
        if (info && !stop) setTracks(tracksRef.current.map((t) => (t.id === info.id ? info : t)));
      }
    };
    for (let i = 0; i < 4; i++) void worker();
    return () => { stop = true; };
  }, [idsKey, setTracks]);

  const importLink = useCallback((text: string): boolean => {
    const link = parseLink(text);
    if (!link) {
      setMessage("Ce lien n'est pas reconnu. Colle un lien YouTube ou YouTube Music.");
      return false;
    }
    if (link.kind === "playlist" && PRIVATE_LISTS.includes(link.id)) {
      setMessage("Tes titres aimés sont toujours privés. Copie-les dans une nouvelle playlist non répertoriée, puis colle son lien.");
      return false;
    }
    const player = playerRef.current;
    if (!player) return false;
    setMessage(null);

    if (link.kind === "video") {
      const known = tracksRef.current.findIndex((t) => t.id === link.id);
      if (known < 0) setTracks([...tracksRef.current, { id: link.id }]);
      play(known < 0 ? tracksRef.current.length - 1 : known);
      return true;
    }
    if (importing) return false;
    player.stopVideo();
    setPlaying(false);
    setImporting(true);

    if (apiKey) {
      fetchPlaylist(link.id, apiKey)
        .then(({ tracks: found, skipped }) => {
          if (!found.length) throw new Error("Aucun titre de cette playlist ne peut être lu hors de YouTube.");
          startPlaylist(found);
          if (skipped) setMessage(`Import réussi. Titres ignorés, car illisibles hors de YouTube : ${skipped}.`);
        })
        .catch((e: Error) => setMessage(e.message))
        .finally(() => setImporting(false));
      return true;
    }
    importRef.current = { timer: window.setTimeout(() => finishImport(null), IMPORT_TIMEOUT_MS) };
    player.cuePlaylist({ listType: "playlist", list: link.id });
    return true;
  }, [apiKey, finishImport, importing, play, setTracks, startPlaylist]);

  const setApiKey = useCallback((value: string) => {
    const key = value.trim();
    setApiKeyState(key);
    if (key) localStorage.setItem(API_KEY_STORAGE, key);
    else localStorage.removeItem(API_KEY_STORAGE);
  }, []);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p || !tracksRef.current.length) return;
    if (playing) p.pauseVideo();
    else p.playVideo();
  }, [playing]);

  const seek = useCallback((ratio: number) => {
    const p = playerRef.current;
    const duration = p?.getDuration();
    if (!p || !duration) return;
    p.seekTo(ratio * duration, true);
    setTime({ current: ratio * duration, duration });
  }, []);

  const pause = useCallback(() => playerRef.current?.pauseVideo(), []);

  /** Pose le bras : lance la lecture à cet endroit du morceau. */
  const dropNeedle = useCallback((ratio: number) => {
    const ratioInTrack = Math.min(Math.max(ratio, 0), 0.99);
    seek(ratioInTrack);
    playerRef.current?.playVideo();
  }, [seek]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    playerRef.current?.setVolume(v);
  }, []);

  return {
    mountRef, ready, tracks, index, playing, importing, message, volume, time,
    current: tracks[index] as Track | undefined,
    play, step, toggle, seek, pause, dropNeedle, setVolume, importLink, apiKey, setApiKey, needsKey,
  };
}
