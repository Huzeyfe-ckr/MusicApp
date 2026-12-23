import type { Track } from "./youtube";

const API = "https://www.googleapis.com/youtube/v3";
const PAGE = 50;

export type ImportResult = { tracks: Track[]; skipped: number };

async function call<T>(path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`).catch(() => {
    throw new Error("Connexion à YouTube impossible. Vérifie ta connexion internet.");
  });
  const data = await res.json().catch(() => null);
  if (res.ok) return data as T;

  const reason: string = data?.error?.details?.[0]?.reason ?? data?.error?.errors?.[0]?.reason ?? "";
  if (res.status === 404) throw new Error("Playlist introuvable. Vérifie qu'elle est publique ou non répertoriée, pas privée.");
  if (/quota/i.test(reason)) throw new Error("Le quota YouTube du jour est atteint. Réessaie demain.");
  if (/API_KEY_INVALID|keyInvalid/.test(reason)) throw new Error("Cette clé YouTube n'est pas valide. Vérifie que tu l'as copiée en entier.");
  if (/SERVICE_DISABLED|accessNotConfigured/.test(reason)) throw new Error("Active « YouTube Data API v3 » dans ton projet Google, puis réessaie.");
  if (/REFERRER|refererBlocked|ipRefererBlocked/i.test(reason)) throw new Error(`Ta clé n'autorise pas cette adresse. Ajoute ${location.origin}/* aux sites autorisés.`);
  throw new Error(`YouTube a refusé la demande (erreur ${res.status}).`);
}

type ItemsPage = {
  nextPageToken?: string;
  items: { snippet: { title: string; videoOwnerChannelTitle?: string; resourceId: { videoId: string } } }[];
};

/** Lit toute la playlist et retire les titres que YouTube ne laisse pas jouer sur un autre site. */
export async function fetchPlaylist(list: string, key: string): Promise<ImportResult> {
  const found = new Map<string, Track>();
  let pageToken = "";
  do {
    const page: ItemsPage = await call("playlistItems", {
      part: "snippet", maxResults: String(PAGE), playlistId: list, key, ...(pageToken && { pageToken }),
    });
    for (const { snippet } of page.items) {
      const id = snippet.resourceId.videoId;
      found.set(id, { id, title: snippet.title, artist: snippet.videoOwnerChannelTitle?.replace(/ - Topic$/, "") });
    }
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);

  const ids = [...found.keys()];
  const batches = Array.from({ length: Math.ceil(ids.length / PAGE) }, (_, i) => ids.slice(i * PAGE, (i + 1) * PAGE));
  const checked = await Promise.all(
    batches.map((batch) =>
      call<{ items: { id: string; status: { embeddable: boolean } }[] }>("videos", { part: "status", id: batch.join(), key }),
    ),
  );
  const playable = new Set(checked.flatMap((r) => r.items).filter((v) => v.status.embeddable).map((v) => v.id));
  const tracks = [...found.values()].filter((t) => playable.has(t.id));
  return { tracks, skipped: found.size - tracks.length };
}
