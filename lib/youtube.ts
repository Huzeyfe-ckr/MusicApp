export type Track = { id: string; title?: string; artist?: string };

export type YTPlayer = {
  cuePlaylist(o: { listType: "playlist"; list: string }): void;
  getPlaylist(): string[] | null;
  cueVideoById(id: string): void;
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(v: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
};

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange: (e: { data: number }) => void;
        onError: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } as const;

let apiPromise: Promise<YTNamespace> | undefined;

export function loadYouTubeApi(): Promise<YTNamespace> {
  apiPromise ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = undefined;
      reject(new Error("YouTube est injoignable."));
    };
    document.head.append(script);
  });
  return apiPromise;
}

const HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"];

export type ParsedLink = { kind: "playlist" | "video"; id: string };

/** Accepte un lien YouTube ou YouTube Music, de playlist ou de morceau. */
export function parseLink(input: string): ParsedLink | null {
  let url: URL;
  try {
    const text = input.trim();
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!HOSTS.includes(url.hostname)) return null;

  const list = url.searchParams.get("list");
  if (list && /^[\w-]{2,}$/.test(list)) return { kind: "playlist", id: list };

  const video = url.hostname === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v");
  return video && /^[\w-]{11}$/.test(video) ? { kind: "video", id: video } : null;
}

/** Titre et artiste, sans clé d'API. */
export async function fetchTrackInfo(id: string): Promise<Track> {
  const target = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${target}`);
  if (!res.ok) throw new Error(`oEmbed ${res.status}`);
  const data: { title: string; author_name: string } = await res.json();
  return { id, title: data.title, artist: data.author_name.replace(/ - Topic$/, "") };
}

/** Nom d'une playlist sans clé. YouTube ne le donne pas toujours. */
export async function fetchPlaylistName(list: string): Promise<string | undefined> {
  const target = encodeURIComponent(`https://www.youtube.com/playlist?list=${list}`);
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${target}`).catch(() => null);
  return res?.ok ? (await res.json()).title : undefined;
}

export const cover = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
export const thumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
