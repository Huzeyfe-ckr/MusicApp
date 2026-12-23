import type { Track } from "./youtube";

export type Playlist = { id: string; name: string; tracks: Track[] };

export type Library = {
  playlists: Playlist[];
  activeId: string | null;
  /** Dernier titre joué dans la playlist active, -1 si aucun. */
  index: number;
  queue: Track[];
  current: Track | null;
  /** Vrai quand le titre en cours vient de la file ou de la recherche, pas de la playlist. */
  aside: boolean;
};

const KEY = "platine:v2";
const OLD_KEY = "platine:v1";
const VOLUME = "platine:volume";
const API_KEY = "platine:youtube-key";

export const EMPTY: Library = { playlists: [], activeId: null, index: -1, queue: [], current: null, aside: false };

export const activePlaylist = (lib: Library) => lib.playlists.find((p) => p.id === lib.activeId);

function parse(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function readLibrary(): Library {
  const saved = parse(KEY);
  if (Array.isArray(saved?.playlists)) return { ...EMPTY, ...saved };

  // Première version de l'app : une seule liste, sans nom.
  const old = parse(OLD_KEY);
  if (!old?.tracks?.length) return EMPTY;
  const index = Math.min(old.index ?? 0, old.tracks.length - 1);
  return {
    ...EMPTY,
    playlists: [{ id: "local-1", name: "Ma playlist", tracks: old.tracks }],
    activeId: "local-1",
    index,
    current: old.tracks[index],
  };
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Stockage plein ou bloqué : l'app continue, les changements ne sont juste pas gardés.
  }
}

export const saveLibrary = (lib: Library) => write(KEY, JSON.stringify(lib));
export const readVolume = (): number => parse(VOLUME) ?? parse(OLD_KEY)?.volume ?? 80;
export const saveVolume = (v: number) => write(VOLUME, String(v));
export const readApiKey = () => localStorage.getItem(API_KEY) ?? "";
export const saveApiKey = (key: string) => (key ? write(API_KEY, key) : localStorage.removeItem(API_KEY));
