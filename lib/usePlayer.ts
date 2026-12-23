"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  activePlaylist, EMPTY, readApiKey, readLibrary, readVolume, saveApiKey, saveLibrary, saveVolume, type Library, type Playlist,
} from "./library";
import { fetchPlaylist } from "./playlistApi";
import { fetchPlaylistName, fetchTrackInfo, loadYouTubeApi, parseLink, STATE, type Track, type YTPlayer } from "./youtube";

// Listes automatiques (titres aimés, vidéos aimées, à regarder plus tard) : même adresse pour tous les comptes.
const PRIVATE_LISTS = ["LM", "LL", "WL"];
const IMPORT_TIMEOUT_MS = 8_000;
const MAX_FAILURES = 5;

export function usePlayer() {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const importRef = useRef<{ timer: number; list: string } | null>(null);
  const failuresRef = useRef(0);
  const libRef = useRef<Library>(EMPTY);

  const [lib, setLibState] = useState<Library>(EMPTY);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [importing, setImporting] = useState(false);
  const [apiKey, setApiKeyState] = useState("");
  const [needsKey, setNeedsKey] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState(80);
  const [time, setTime] = useState({ current: 0, duration: 0 });

  const update = useCallback((patch: Partial<Library>) => {
    libRef.current = { ...libRef.current, ...patch };
    setLibState(libRef.current);
  }, []);

  const updatePlaylist = useCallback((id: string, change: (p: Playlist) => Playlist) => {
    update({ playlists: libRef.current.playlists.map((p) => (p.id === id ? change(p) : p)) });
  }, [update]);

  const start = useCallback((track: Track, patch: Partial<Library>) => {
    update({ ...patch, current: track });
    setTime({ current: 0, duration: 0 });
    playerRef.current?.loadVideoById(track.id);
  }, [update]);

  const play = useCallback((index: number) => {
    const track = activePlaylist(libRef.current)?.tracks[index];
    if (track) start(track, { index, aside: false });
  }, [start]);

  const playAside = useCallback((track: Track) => start(track, { aside: true }), [start]);

  const playQueued = useCallback((position: number) => {
    const { queue } = libRef.current;
    if (queue[position]) start(queue[position], { queue: queue.filter((_, i) => i !== position), aside: true });
  }, [start]);

  const hasNext = useCallback(() => {
    const { queue, index } = libRef.current;
    return queue.length > 0 || index < (activePlaylist(libRef.current)?.tracks.length ?? 0) - 1;
  }, []);

  const step = useCallback((delta: 1 | -1) => {
    const { queue, index, aside } = libRef.current;
    const count = activePlaylist(libRef.current)?.tracks.length ?? 0;
    if (delta === 1 && queue.length) playQueued(0);
    else if (!count) return;
    else if (delta === -1 && aside) play(Math.max(index, 0));
    else play((index + delta + count) % count);
  }, [play, playQueued]);

  const storePlaylist = useCallback((next: Playlist) => {
    const { playlists } = libRef.current;
    const known = playlists.some((p) => p.id === next.id);
    failuresRef.current = 0;
    update({
      playlists: known ? playlists.map((p) => (p.id === next.id ? next : p)) : [...playlists, next],
      activeId: next.id,
    });
    play(0);
  }, [play, update]);

  const defaultName = () => `Playlist ${libRef.current.playlists.length + 1}`;

  // Import sans clé : le lecteur YouTube donne la liste, sauf si le premier titre interdit la lecture externe.
  const finishImport = useCallback((ids: string[] | null) => {
    const pending = importRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    importRef.current = null;
    setImporting(false);
    if (!ids?.length) {
      setNeedsKey(true);
      setMessage("YouTube bloque l'import de cette playlist sans clé. Ajoute ta clé YouTube gratuite ci-dessous, puis réessaie.");
      return;
    }
    storePlaylist({ id: pending.list, name: defaultName(), tracks: [...new Set(ids)].map((id) => ({ id })) });
    void fetchPlaylistName(pending.list).then((name) => name && updatePlaylist(pending.list, (p) => ({ ...p, name })));
  }, [storePlaylist, updatePlaylist]);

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
        if (state === STATE.ENDED && hasNext()) step(1);
      },
      onError(code) {
        if (importRef.current) return finishImport(null);
        setPlaying(false);
        if (code === 153) {
          setMessage("YouTube refuse la lecture depuis cette adresse. Ouvre l'app depuis un site web, pas comme un fichier.");
          return;
        }
        failuresRef.current += 1;
        const skip = failuresRef.current < MAX_FAILURES && hasNext();
        setMessage(`Ce morceau n'est pas lisible hors de YouTube.${skip ? " On passe au suivant." : ""}`);
        if (skip) step(1);
      },
    };
  }, [finishImport, hasNext, step]);

  useEffect(() => {
    const saved = readLibrary();
    const savedVolume = readVolume();
    update(saved);
    setVolumeState(savedVolume);
    setApiKeyState(readApiKey());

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
              player!.setVolume(savedVolume);
              const { current } = libRef.current;
              if (current) player!.cueVideoById(current.id);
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
  }, [update]);

  useEffect(() => {
    if (lib !== EMPTY) saveLibrary(lib);
  }, [lib]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const p = playerRef.current;
      if (p) setTime({ current: p.getCurrentTime(), duration: p.getDuration() });
    }, 250);
    return () => clearInterval(timer);
  }, [playing]);

  // Titres manquants de la playlist affichée, quelques-uns à la fois.
  const missing = activePlaylist(lib)?.tracks.filter((t) => !t.title).map((t) => t.id).join() ?? "";
  const triedRef = useRef(new Set<string>());
  useEffect(() => {
    const queue = missing.split(",").filter((id) => id && !triedRef.current.has(id));
    const fill = (info: Track) => (t: Track) => (t.id === info.id ? info : t);
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        if (triedRef.current.has(id)) continue;
        triedRef.current.add(id);
        const info = await fetchTrackInfo(id).catch(() => null);
        if (!info) continue;
        const { playlists, queue: next, current } = libRef.current;
        update({
          playlists: playlists.map((p) => (p.tracks.some((t) => t.id === id) ? { ...p, tracks: p.tracks.map(fill(info)) } : p)),
          queue: next.map(fill(info)),
          current: current?.id === id ? info : current,
        });
      }
    };
    for (let i = 0; i < 4; i++) void worker();
  }, [missing, update]);

  const createPlaylist = useCallback((name: string, tracks: Track[] = []) => {
    const id = `local-${Date.now()}`;
    update({ playlists: [...libRef.current.playlists, { id, name, tracks }], activeId: id, index: -1 });
  }, [update]);

  const addToPlaylist = useCallback((track: Track) => {
    const active = activePlaylist(libRef.current);
    if (!active) createPlaylist("Mes titres", [track]);
    else if (!active.tracks.some((t) => t.id === track.id)) updatePlaylist(active.id, (p) => ({ ...p, tracks: [...p.tracks, track] }));
  }, [createPlaylist, updatePlaylist]);

  const openPlaylist = useCallback((id: string) => {
    const { playlists, current, aside } = libRef.current;
    const tracks = playlists.find((p) => p.id === id)?.tracks ?? [];
    update({ activeId: id, index: aside ? -1 : tracks.findIndex((t) => t.id === current?.id) });
  }, [update]);

  const renamePlaylist = useCallback((id: string, name: string) => {
    if (name.trim()) updatePlaylist(id, (p) => ({ ...p, name: name.trim() }));
  }, [updatePlaylist]);

  const deletePlaylist = useCallback((id: string) => {
    const { playlists, activeId } = libRef.current;
    const rest = playlists.filter((p) => p.id !== id);
    update({ playlists: rest });
    if (id !== activeId) return;
    if (rest[0]) openPlaylist(rest[0].id);
    else update({ activeId: null, index: -1 });
  }, [openPlaylist, update]);

  const removeTrack = useCallback((position: number) => {
    const { activeId, index } = libRef.current;
    if (!activeId) return;
    updatePlaylist(activeId, (p) => ({ ...p, tracks: p.tracks.filter((_, i) => i !== position) }));
    if (position <= index) update({ index: index - 1 });
  }, [update, updatePlaylist]);

  const enqueue = useCallback((track: Track) => update({ queue: [...libRef.current.queue, track] }), [update]);
  const removeQueued = useCallback((position: number) => {
    update({ queue: libRef.current.queue.filter((_, i) => i !== position) });
  }, [update]);

  const importLink = useCallback((text: string) => {
    const link = parseLink(text);
    if (!link) return setMessage("Ce lien n'est pas reconnu. Colle un lien YouTube ou YouTube Music.");
    if (link.kind === "playlist" && PRIVATE_LISTS.includes(link.id)) {
      return setMessage("Tes titres aimés sont toujours privés. Copie-les dans une nouvelle playlist non répertoriée, puis colle son lien.");
    }
    const player = playerRef.current;
    if (!player || importing) return;
    setMessage(null);

    if (link.kind === "video") {
      addToPlaylist({ id: link.id });
      play(activePlaylist(libRef.current)!.tracks.findIndex((t) => t.id === link.id));
      return;
    }
    setImporting(true);

    if (apiKey) {
      fetchPlaylist(link.id, apiKey)
        .then(({ name, tracks, skipped }) => {
          if (!tracks.length) throw new Error("Aucun titre de cette playlist ne peut être lu hors de YouTube.");
          storePlaylist({ id: link.id, name: name ?? defaultName(), tracks });
          if (skipped) setMessage(`Import réussi. Titres ignorés, car illisibles hors de YouTube : ${skipped}.`);
        })
        .catch((e: Error) => setMessage(e.message))
        .finally(() => setImporting(false));
      return;
    }
    player.stopVideo();
    setPlaying(false);
    importRef.current = { list: link.id, timer: window.setTimeout(() => finishImport(null), IMPORT_TIMEOUT_MS) };
    player.cuePlaylist({ listType: "playlist", list: link.id });
  }, [addToPlaylist, apiKey, finishImport, importing, play, storePlaylist]);

  const setApiKey = useCallback((value: string) => {
    setApiKeyState(value.trim());
    saveApiKey(value.trim());
  }, []);

  const toggle = useCallback(() => {
    if (!libRef.current.current) return;
    if (playing) playerRef.current?.pauseVideo();
    else playerRef.current?.playVideo();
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
    seek(Math.min(Math.max(ratio, 0), 0.99));
    playerRef.current?.playVideo();
  }, [seek]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    saveVolume(v);
    playerRef.current?.setVolume(v);
  }, []);

  return {
    mountRef, ready, playing, importing, message, volume, time, apiKey, needsKey,
    playlists: lib.playlists, active: activePlaylist(lib), index: lib.index, queue: lib.queue, aside: lib.aside, current: lib.current,
    play, playAside, playQueued, step, toggle, seek, pause, dropNeedle, setVolume, importLink, setApiKey,
    createPlaylist, openPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeTrack, enqueue, removeQueued,
  };
}

export type PlayerApi = ReturnType<typeof usePlayer>;
