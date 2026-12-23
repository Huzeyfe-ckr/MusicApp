"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clock, paletteFor, waveFor } from "@/lib/look";
import { usePlayer } from "@/lib/usePlayer";
import { thumbnail, type Track } from "@/lib/youtube";
import { Turntable } from "./Turntable";
import { Waves } from "./Waves";

const BARS = 90;

export function Player() {
  const p = usePlayer();
  const progress = p.time.duration ? p.time.current / p.time.duration : 0;
  const palette = paletteFor(p.current?.id);
  const { toggle, step } = p;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, button, a") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      if (e.code === "ArrowRight") step(1);
      if (e.code === "ArrowLeft") step(-1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [toggle, step]);

  return (
    <main
      className="stage relative flex min-h-dvh overflow-x-clip flex-col bg-night font-sans text-white lg:h-dvh lg:min-h-[640px] lg:overflow-hidden"
      style={{ "--night": palette.night, "--sand": palette.sand, "--accent": palette.accent, "--glow": palette.glow } as React.CSSProperties}
    >
      <div className="absolute inset-0 overflow-hidden">
        <Waves cx={90} cy={790} className="text-(--glow) opacity-55" />
      </div>
      <div className="split absolute inset-0 hidden bg-sand lg:block">
        <Waves cx={1400} cy={20} className="text-accent opacity-20" />
      </div>

      <div className="relative grid flex-1 grid-cols-[minmax(0,1fr)] gap-10 px-6 pt-8 pb-10 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,min(38vw,62vh))_minmax(0,1fr)] lg:items-center lg:gap-[3vw] lg:px-[4vw] lg:py-8">
        <section className="order-2 flex min-h-0 flex-col lg:order-none lg:h-full">
          <p className="hidden text-lg font-bold lg:block">Platine</p>
          <div className="lg:mt-[7vh]">
            <h1 className="line-clamp-3 text-4xl leading-[1.02] font-extrabold tracking-tight text-balance break-words xl:text-5xl">
              {p.current ? (p.current.title ?? "Titre inconnu") : "Pose ta première playlist"}
            </h1>
            <p className="mt-3 text-lg text-white/70">
              {p.current ? p.current.artist : "Colle un lien YouTube Music et le disque se met à tourner."}
            </p>
          </div>
          <TrackList tracks={p.tracks} index={p.index} playing={p.playing} onPlay={p.play} />
        </section>

        <div className="order-1 mx-auto w-full max-w-[min(80vw,420px)] pt-4 lg:order-none lg:max-w-none">
          <Turntable id={p.current?.id} playing={p.playing} progress={progress} onDrop={p.dropNeedle} onLift={p.pause} />
        </div>

        <section className="relative z-10 order-3 -mx-6 bg-sand px-6 py-8 text-neutral-900 lg:order-none lg:mx-0 lg:bg-transparent lg:p-0">
          {/* Règles YouTube : lecteur toujours visible, au moins 200 × 200 px, rien par-dessus. */}
          <div
            ref={p.mountRef}
            className="aspect-video min-h-[200px] w-full overflow-hidden bg-black shadow-xl [&>iframe]:size-full"
          />
          <ImportForm ready={p.ready} importing={p.importing} onImport={p.importLink} />
          <p role="status" className="mt-3 text-sm font-semibold empty:hidden">{p.message}</p>
          <KeyField value={p.apiKey} onChange={p.setApiKey} forceOpen={p.needsKey} />
        </section>
      </div>

      <footer className="relative flex h-20 shrink-0 items-center gap-4 bg-black px-4 lg:gap-6 lg:px-[4vw]">
        <div className="flex items-center gap-1">
          <IconButton label="Morceau précédent" disabled={!p.current} onClick={() => p.step(-1)} path="M6 5h2v14H6zM20 5v14L9 12z" />
          <button
            type="button"
            aria-label={p.playing ? "Pause" : "Lecture"}
            disabled={!p.current || !p.ready}
            onClick={p.toggle}
            className="grid size-12 cursor-pointer place-items-center rounded-full bg-accent transition active:scale-95 disabled:cursor-default disabled:opacity-40"
          >
            <Icon path={p.playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z"} />
          </button>
          <IconButton label="Morceau suivant" disabled={!p.current} onClick={() => p.step(1)} path="M16 5h2v14h-2zM4 5v14l11-7z" />
        </div>
        <span className="w-10 text-right text-sm tabular-nums">{clock(p.time.current)}</span>
        <Wave id={p.current?.id} progress={progress} duration={p.time.duration} onSeek={p.seek} />
        <span className="w-10 text-sm text-white/60 tabular-nums">{clock(p.time.duration)}</span>
        <input
          type="range" min={0} max={100} value={p.volume} aria-label="Volume"
          onChange={(e) => p.setVolume(Number(e.target.value))}
          className="hidden w-28 cursor-pointer accent-accent sm:block"
        />
      </footer>
    </main>
  );
}

function TrackList({ tracks, index, playing, onPlay }: {
  tracks: Track[]; index: number; playing: boolean; onPlay: (i: number) => void;
}) {
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [index]);
  if (!tracks.length) return null;
  return (
    <ol className="tracks mt-8 max-h-96 min-h-0 overflow-y-auto lg:max-h-none lg:flex-1">
      {tracks.map((t, i) => (
        <li key={t.id} ref={i === index ? activeRef : undefined}>
          <button
            type="button"
            aria-current={i === index ? "true" : undefined}
            onClick={() => onPlay(i)}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors -outline-offset-2 ${i === index ? "bg-white/12" : "hover:bg-white/6"}`}
          >
            <span className="w-6 text-sm text-white/50 tabular-nums">{i + 1}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbnail(t.id)} alt="" loading="lazy" className="size-10 rounded-sm bg-white/10 object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{t.title ?? "Titre inconnu"}</span>
              <span className="block truncate text-sm text-white/60">{t.artist}</span>
            </span>
            {i === index && playing && <span className="size-2 rounded-full bg-accent" />}
          </button>
        </li>
      ))}
    </ol>
  );
}

function ImportForm({ ready, importing, onImport }: {
  ready: boolean; importing: boolean; onImport: (link: string) => void;
}) {
  const [link, setLink] = useState("");
  return (
    <form
      className="mt-6"
      onSubmit={(e) => {
        e.preventDefault();
        onImport(link);
      }}
    >
      <label htmlFor="link" className="font-bold">Importer une playlist</label>
      <div className="mt-2 flex gap-2">
        <input
          id="link" value={link} onChange={(e) => setLink(e.target.value)} required
          inputMode="url" autoComplete="off" placeholder="music.youtube.com/playlist?list=…"
          className="h-11 min-w-0 flex-1 rounded-full bg-white px-5 placeholder:text-neutral-500"
        />
        <button
          type="submit" disabled={!ready || importing}
          className="h-11 cursor-pointer rounded-full bg-neutral-900 px-5 font-bold text-white transition active:scale-95 disabled:cursor-default disabled:opacity-50"
        >
          {importing ? "Import…" : "Importer"}
        </button>
      </div>
      <p className="mt-3 text-sm text-neutral-800">
        Playlist Spotify ou Deezer ? Copie-la d&apos;abord vers YouTube Music avec{" "}
        <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer" className="font-semibold underline">Tune My Music</a>,
        puis colle son lien ici.
      </p>
    </form>
  );
}

function KeyField({ value, onChange, forceOpen }: {
  value: string; onChange: (key: string) => void; forceOpen: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="mt-3 text-sm">
      <summary className="cursor-pointer font-semibold">Clé YouTube {value ? "(enregistrée)" : "(gratuite)"}</summary>
      <label className="mt-2 block">
        <span className="text-neutral-800">
          Elle permet d&apos;importer toutes tes playlists publiques. Elle reste dans ce navigateur.{" "}
          <a
            href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
            target="_blank" rel="noreferrer" className="font-semibold underline"
          >
            Créer une clé
          </a>
        </span>
        <input
          type="password" value={value} onChange={(e) => onChange(e.target.value)}
          autoComplete="off" spellCheck={false} placeholder="AIza…"
          className="mt-2 h-10 w-full rounded-full bg-white px-5 placeholder:text-neutral-500"
        />
      </label>
    </details>
  );
}

function Wave({ id, progress, duration, onSeek }: {
  id?: string; progress: number; duration: number; onSeek: (ratio: number) => void;
}) {
  const bars = useMemo(() => (id ? waveFor(id, BARS) : Array<number>(BARS).fill(0.12)), [id]);
  return (
    <div className="relative h-12 min-w-0 flex-1">
      <div className="flex h-full items-end sm:gap-px" aria-hidden>
        {bars.map((h, i) => (
          <span
            key={i}
            className={`flex-1 ${id && i / BARS < progress ? "bg-accent" : "bg-white/20"}`}
            style={{ height: `${h * 100}%` }}
          />
        ))}
      </div>
      <input
        type="range" min={0} max={1000} value={Math.round(progress * 1000)} disabled={!duration}
        aria-label="Position dans le morceau" aria-valuetext={clock(progress * duration)}
        onChange={(e) => onSeek(Number(e.target.value) / 1000)}
        className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
      />
      <div className="pointer-events-none absolute -inset-1 hidden rounded-sm border-2 border-accent peer-focus-visible:block" />
    </div>
  );
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden><path d={path} /></svg>
);

function IconButton({ label, path, ...rest }: {
  label: string; path: string; disabled: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button" aria-label={label} {...rest}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-white/80 transition hover:text-white active:scale-95 disabled:cursor-default disabled:opacity-40"
    >
      <Icon path={path} />
    </button>
  );
}
