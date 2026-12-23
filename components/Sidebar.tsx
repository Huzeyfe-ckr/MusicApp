"use client";

import { useState, type ReactNode } from "react";
import { searchMusic } from "@/lib/playlistApi";
import type { PlayerApi } from "@/lib/usePlayer";
import type { Track } from "@/lib/youtube";
import { PATHS, RowAction, TrackRow } from "./ui";

const field = "h-11 min-w-0 flex-1 rounded-full bg-white px-5 text-base placeholder:text-neutral-500";
const action =
  "h-11 shrink-0 cursor-pointer rounded-full bg-neutral-900 px-5 font-bold text-white transition active:scale-95 disabled:cursor-default disabled:opacity-50";

export function Sidebar({ p, settings }: { p: PlayerApi; settings: ReactNode }) {
  const [tab, setTab] = useState<"playlists" | "search" | "settings">("playlists");
  return (
    <div className="order-4 -mx-5 flex min-h-0 flex-1 flex-col bg-sand px-5 py-7 lg:order-none lg:mx-0 lg:mt-5 lg:bg-transparent lg:p-0">
      <div className="flex gap-4 font-bold sm:gap-5 sm:text-lg lg:gap-3 lg:text-base xl:gap-5 xl:text-lg">
        {([["playlists", "Playlists"], ["search", "Recherche"], ["settings", "Réglages"]] as const).map(([id, label]) => (
          <button
            key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={`cursor-pointer border-b-2 pb-1 transition-colors ${tab === id ? "border-neutral-900" : "border-transparent text-neutral-900/65 hover:text-neutral-900"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm font-semibold empty:hidden">{p.message}</p>
      <div className="tracks -mx-1 mt-3 min-h-0 flex-1 overflow-y-auto px-1 pt-1 pb-2">
        <div hidden={tab !== "playlists"}><Playlists p={p} /></div>
        <div hidden={tab !== "search"}><Search p={p} /></div>
        <div hidden={tab !== "settings"}>{settings}</div>
      </div>
    </div>
  );
}

function Playlists({ p }: { p: PlayerApi }) {
  const [link, setLink] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  return (
    <>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); p.importLink(link); }}>
        <input
          id="link" aria-label="Lien de la playlist" value={link} onChange={(e) => setLink(e.target.value)} required
          inputMode="url" autoComplete="off" placeholder="Lien de playlist YouTube Music" className={field}
        />
        <button type="submit" disabled={!p.ready || p.importing} className={action}>{p.importing ? "Import…" : "Importer"}</button>
      </form>
      <KeyField value={p.apiKey} onChange={p.setApiKey} forceOpen={p.needsKey} />

      <ul className="mt-4">
        {p.playlists.map((list) => (
          <li key={list.id} className={`flex items-center rounded-sm pr-1 ${list.id === p.active?.id ? "bg-current/10" : "hover:bg-current/5"}`}>
            <button
              type="button" onClick={() => p.openPlaylist(list.id)} aria-current={list.id === p.active?.id ? "true" : undefined}
              className="min-w-0 flex-1 cursor-pointer rounded-sm px-3 py-2 text-left -outline-offset-2"
            >
              <span className="block truncate font-semibold">{list.name}</span>
              <span className="text-sm opacity-75">{list.tracks.length} {list.tracks.length > 1 ? "titres" : "titre"}</span>
            </button>
            {confirming === list.id ? (
              <button
                type="button" autoFocus onBlur={() => setConfirming(null)} onClick={() => p.deletePlaylist(list.id)}
                className="h-9 cursor-pointer rounded-full bg-neutral-900 px-4 text-sm font-bold text-white"
              >
                Supprimer ?
              </button>
            ) : (
              <RowAction label={`Supprimer ${list.name}`} path={PATHS.remove} onClick={() => setConfirming(list.id)} />
            )}
          </li>
        ))}
      </ul>
      <button
        type="button" onClick={() => p.createPlaylist(`Playlist ${p.playlists.length + 1}`)}
        className="mt-2 cursor-pointer rounded-sm px-3 py-2 font-semibold underline-offset-4 hover:underline"
      >
        Nouvelle playlist
      </button>
      <p className="mt-2 px-3 text-sm text-neutral-800">
        Playlist Spotify ou Deezer ? Copie-la vers YouTube Music avec{" "}
        <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer" className="font-semibold underline">Tune My Music</a>.
      </p>
    </>
  );
}

function Search({ p }: { p: PlayerApi }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<{ loading?: boolean; error?: string; results?: Track[] }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || state.loading) return;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    try {
      setState({ results: await searchMusic(query, p.apiKey) });
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  };

  if (!p.apiKey) {
    return (
      <>
        <p>La recherche a besoin de ta clé YouTube.</p>
        <KeyField value="" onChange={p.setApiKey} forceOpen />
      </>
    );
  }
  return (
    <>
      <form className="flex gap-2" onSubmit={submit}>
        <input
          type="search" aria-label="Rechercher un titre ou un artiste" value={query} onChange={(e) => setQuery(e.target.value)} required
          autoComplete="off" placeholder="Titre ou artiste" className={field}
        />
        <button type="submit" disabled={state.loading} className={action}>{state.loading ? "Recherche…" : "Chercher"}</button>
      </form>
      {state.error && <p role="alert" className="mt-3 text-sm font-semibold">{state.error}</p>}
      {state.results?.length === 0 && <p className="mt-3">Aucun résultat. Essaie avec le nom de l&apos;artiste.</p>}
      <ul className="mt-3">
        {state.results?.map((t) => {
          const added = p.active?.tracks.some((x) => x.id === t.id);
          return (
            <li key={t.id}>
              <TrackRow track={t} active={p.aside && p.current?.id === t.id} playing={p.playing} onPlay={() => p.playAside(t)}>
                <RowAction label="Ajouter à la file d'attente" path={PATHS.queue} onClick={() => p.enqueue(t)} />
                <RowAction
                  label={added ? "Déjà dans la playlist" : `Ajouter à ${p.active?.name ?? "une playlist"}`}
                  path={added ? PATHS.check : PATHS.add} disabled={added} onClick={() => p.addToPlaylist(t)}
                />
              </TrackRow>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function KeyField({ value, onChange, forceOpen }: { value: string; onChange: (key: string) => void; forceOpen: boolean }) {
  const [draft, setDraft] = useState("");
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? (forceOpen && !value);
  return (
    <details open={open} onToggle={(e) => e.currentTarget.open !== open && setToggled(e.currentTarget.open)} className="mt-3 text-sm">
      <summary className="cursor-pointer font-semibold">Clé YouTube {value ? "(enregistrée)" : "(gratuite)"}</summary>
      <p className="mt-2 text-neutral-800">
        Elle sert à la recherche et à l&apos;import de toutes tes playlists publiques. Elle reste dans ce navigateur.{" "}
        <a
          href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
          target="_blank" rel="noreferrer" className="font-semibold underline"
        >
          Créer une clé
        </a>
      </p>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); onChange(draft); setDraft(""); setToggled(null); }}
      >
        <input
          type="password" aria-label="Clé YouTube" value={draft} onChange={(e) => setDraft(e.target.value)} required
          autoComplete="off" spellCheck={false} placeholder={value ? "Remplacer la clé" : "AIza…"} className={field}
        />
        <button type="submit" className={action}>Enregistrer</button>
      </form>
    </details>
  );
}
