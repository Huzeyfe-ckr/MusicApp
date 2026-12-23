"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useJournal } from "@/lib/journal";
import type { Playlist } from "@/lib/library";
import { clock, paletteFor, waveFor } from "@/lib/look";
import { usePlayer, type PlayerApi } from "@/lib/usePlayer";
import { useLight } from "@/lib/useLight";
import { useSettings } from "@/lib/useSettings";
import { useSounds } from "@/lib/useSounds";
import { useIdle, useView, type View } from "@/lib/useView";
import { Deck } from "./Deck";
import { Journal } from "./Journal";
import { SettingsPanel } from "./SettingsPanel";
import { ShareCard } from "./ShareCard";
import { Shelf } from "./Shelf";
import { Sidebar } from "./Sidebar";
import { Turntable } from "./Turntable";
import { Icon, PATHS, RowAction, TrackRow } from "./ui";
import { Waves } from "./Waves";

const BARS = 90;

const FULL = {
  frame:
    "relative flex flex-1 flex-col gap-6 px-5 lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,min(38vw,62vh))_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-center lg:gap-[3vw] lg:px-[4vw] lg:pt-8 lg:pb-4",
  record: "order-2 mx-auto w-full max-w-[min(76vw,340px)] pt-2 lg:order-none lg:max-w-none lg:pt-0",
  side: "contents text-neutral-900 lg:relative lg:z-10 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:pt-[3vh]",
  video: "tall:sticky top-0 z-20 order-1 -mx-5 max-h-[34dvh] shadow-xl lg:static lg:order-none lg:mx-0 lg:max-h-none lg:w-full",
};

// Étagère, carnet et carte : la page prend toute la place, la vidéo reste en haut sur mobile et dans le coin sur ordinateur.
const PAGE = {
  frame: "relative flex flex-1 flex-col px-5 lg:min-h-0 lg:px-[4vw] lg:pt-8",
  video: "max-lg:tall:sticky max-lg:top-0 z-20 order-1 -mx-5 max-h-[34dvh] shadow-xl lg:absolute lg:right-[4vw] lg:bottom-6 lg:mx-0 lg:max-h-none lg:w-[min(24vw,340px)]",
};
const DECK_VIDEO = "fixed right-4 bottom-4 z-20 w-[200px]";

export function Player() {
  const p = usePlayer();
  const { view, setView, toggleView } = useView();
  const { settings, change } = useSettings();
  const [shelfTrack, setShelfTrack] = useState<string>();
  const deck = view === "deck";
  const full = view === "full";
  const page = !deck && !full;
  const light = useLight(settings.light);
  const sounds = useSounds({ enabled: settings.sounds, playing: p.playing, trackId: p.current?.id, volume: p.volume });
  useJournal(p.current, p.playing, p.time.current);
  const idle = useIdle(deck);
  const progress = p.time.duration ? p.time.current / p.time.duration : 0;
  const palette = paletteFor(view === "shelf" ? shelfTrack : p.current?.id);
  const { toggle, step } = p;
  const canStep = p.queue.length > 0 || Boolean(p.active?.tracks.length);

  useEffect(() => { scrollTo(0, 0); }, [view]);

  const drop = (ratio: number) => {
    if (p.playing) void sounds.needle();
    p.dropNeedle(ratio);
  };

  const pickPlaylist = (list: Playlist) => {
    setView("full");
    if (list.id === p.active?.id && p.playing && !p.aside) return;
    p.openPlaylist(list.id);
    // La platine s'affiche d'abord avec l'ancien disque, pour qu'on voie le nouveau se poser.
    setTimeout(() => p.play(0), 80);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && page) return setView("full");
      if ((e.target as HTMLElement).closest("input, button, a, summary") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      if (e.code === "ArrowRight" && view !== "shelf") step(1);
      if (e.code === "ArrowLeft" && view !== "shelf") step(-1);
      if (e.key === "v") toggleView();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [toggle, step, toggleView, view, page, setView]);

  return (
    <main
      className="stage relative flex min-h-dvh flex-col overflow-x-clip bg-night font-sans text-white lg:h-dvh lg:min-h-[640px] lg:overflow-hidden"
      style={{ "--night": palette.night, "--sand": palette.sand, "--accent": palette.accent, "--glow": palette.glow } as React.CSSProperties}
    >
      <div className={`absolute inset-0 overflow-hidden ${deck ? "hidden" : ""}`}>
        <Waves cx={90} cy={790} className="text-(--glow) opacity-55" />
      </div>
      <div className={`split absolute inset-0 hidden bg-sand ${full ? "lg:block" : ""}`}>
        <Waves cx={1400} cy={20} className="text-accent opacity-20" />
      </div>
      {!deck && light && <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50 mix-blend-multiply" style={{ background: light.tint }} />}

      {deck && <Deck p={p} progress={progress} idle={idle} edition={settings.edition} light={light} onDrop={drop} onExit={toggleView} />}

      {/* Toutes les vues partagent les mêmes éléments : déplacer le lecteur YouTube dans la page couperait la musique. */}
      <div className={deck ? "contents" : page ? PAGE.frame : FULL.frame}>
        {page && (
          <div className="order-2 flex flex-1 flex-col pt-5 lg:order-none lg:min-h-0 lg:pt-0">
            <Nav view={view} onChange={setView} />
            {view === "shelf" && (
              <Shelf playlists={p.playlists} activeId={p.active?.id} onFront={setShelfTrack} onPick={pickPlaylist} onImport={() => setView("full")} />
            )}
            {view === "journal" && <Journal currentId={p.current?.id} playing={p.playing} onPlay={p.playAside} />}
            {view === "card" && p.current && <ShareCard track={p.current} edition={settings.edition} />}
          </div>
        )}
        <section className={!full ? "hidden" : "order-3 flex min-h-0 flex-col lg:order-none lg:h-full"}>
          <Nav view={view} onChange={setView} />
          <div className="mt-6 lg:mt-[4vh]">
            <h1 className="line-clamp-3 text-3xl leading-[1.02] sm:text-4xl font-extrabold tracking-tight text-balance break-words xl:text-5xl">
              {p.current ? (p.current.title ?? "Titre inconnu") : "Pose ta première playlist"}
            </h1>
            <p className="mt-3 text-lg text-white/70">
              {p.current ? p.current.artist : "Colle un lien YouTube Music et le disque se met à tourner."}
            </p>
            {p.current && (
              <button
                type="button" onClick={() => setView("card")}
                className="mt-3 -ml-1 flex h-9 cursor-pointer items-center gap-1.5 rounded-full pr-3 font-semibold text-white/80 transition-colors hover:text-white"
              >
                <Icon path={PATHS.share} className="size-5" /> Partager
              </button>
            )}
          </div>
          <Lists p={p} />
        </section>

        <div className={full ? FULL.record : "hidden"}>
          {full && <Turntable id={p.current?.id} playing={p.playing} progress={progress} onDrop={drop} onLift={p.pause} />}
        </div>

        {/* Sur mobile, la vidéo reste en haut et le panneau passe sous la liste : la section ne compte plus dans la mise en page. */}
        <section className={full ? FULL.side : "contents"}>
          {/* Règles YouTube : lecteur toujours visible, au moins 200 × 200 px, rien par-dessus. */}
          <div
            ref={p.mountRef}
            className={`after-splash aspect-video min-h-[200px] shrink-0 overflow-hidden bg-black [&>iframe]:size-full ${deck ? DECK_VIDEO : page ? PAGE.video : FULL.video}`}
          />
          <div className={full ? "contents" : "hidden"}>
            <Sidebar p={p} settings={<SettingsPanel settings={settings} onChange={change} onOpenDeck={toggleView} />} />
          </div>
        </section>
      </div>

      <footer className={`tall:sticky bottom-0 z-20 shrink-0 ${deck ? "hidden" : "grid lg:flex"} grid-cols-[2.5rem_1fr_2.5rem] items-center gap-x-3 bg-black px-5 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] lg:relative lg:h-20 lg:gap-6 lg:px-[4vw] lg:py-0`}>
        <div className="col-span-3 col-start-1 row-start-2 flex items-center justify-center gap-3 lg:order-none lg:gap-1">
          <StepButton label="Morceau précédent" disabled={!canStep} onClick={() => p.step(-1)} path={PATHS.previous} />
          <button
            type="button"
            aria-label={p.playing ? "Pause" : "Lecture"}
            disabled={!p.current || !p.ready}
            onClick={p.toggle}
            className="grid size-12 cursor-pointer place-items-center rounded-full bg-accent transition active:scale-95 disabled:cursor-default disabled:opacity-40"
          >
            <Icon path={p.playing ? PATHS.pause : PATHS.play} />
          </button>
          <StepButton label="Morceau suivant" disabled={!canStep} onClick={() => p.step(1)} path={PATHS.next} />
        </div>
        <span className="w-10 text-right text-sm tabular-nums">{clock(p.time.current)}</span>
        <Wave id={p.current?.id} progress={progress} duration={p.time.duration} onSeek={p.seek} />
        <span className="w-10 text-sm text-white/60 tabular-nums">{clock(p.time.duration)}</span>
        <input
          type="range" min={0} max={100} value={p.volume} aria-label="Volume"
          onChange={(e) => p.setVolume(Number(e.target.value))}
          className="hidden w-28 cursor-pointer accent-accent lg:block"
        />
        <button
          type="button" onClick={toggleView} aria-label="Vue platine" title="Vue platine (V)"
          className="order-last col-start-3 row-start-2 grid size-11 cursor-pointer place-items-center justify-self-end rounded-full text-white/80 transition hover:text-white active:scale-95"
        >
          <Icon path={PATHS.deck} />
        </button>
      </footer>
    </main>
  );
}

const PLACES: [View, string][] = [["full", "Platine"], ["shelf", "Étagère"], ["journal", "Carnet"]];

function Nav({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <nav className="flex gap-5 text-lg" aria-label="Pages">
      {PLACES.map(([id, label]) => (
        <button
          key={id} type="button" onClick={() => onChange(id)} aria-current={view === id ? "page" : undefined}
          className={`cursor-pointer font-bold transition-colors ${view === id ? "" : "text-white/65 hover:text-white"}`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

function Lists({ p }: { p: PlayerApi }) {
  const activeRef = useRef<HTMLLIElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Seule la liste défile : scrollIntoView ferait aussi bouger toute la page sur mobile.
    const row = activeRef.current?.getBoundingClientRect();
    const box = boxRef.current?.getBoundingClientRect();
    if (!row || !box) return;
    if (row.top < box.top) boxRef.current!.scrollTop -= box.top - row.top;
    else if (row.bottom > box.bottom) boxRef.current!.scrollTop += row.bottom - box.bottom;
  }, [p.index, p.active?.id]);

  return (
    <div ref={boxRef} className="tracks mt-6 max-h-[60dvh] min-h-0 overflow-y-auto lg:max-h-none lg:flex-1">
      {p.queue.length > 0 && (
        <>
          <h2 className="px-2 font-bold">À suivre</h2>
          <ul className="mt-1 mb-5">
            {p.queue.map((t, i) => (
              <li key={`${t.id}-${i}`}>
                <TrackRow track={t} onPlay={() => p.playQueued(i)}>
                  <RowAction label="Retirer de la file" path={PATHS.remove} onClick={() => p.removeQueued(i)} />
                </TrackRow>
              </li>
            ))}
          </ul>
        </>
      )}
      {p.active && (
        <>
          <PlaylistName key={`${p.active.id}:${p.active.name}`} name={p.active.name} onRename={(name) => p.renamePlaylist(p.active!.id, name)} />
          {p.active.tracks.length === 0 && (
            <p className="mt-2 px-2 text-white/70">Cette playlist est vide. Ajoute des titres depuis la recherche.</p>
          )}
          <ol className="mt-1">
            {p.active.tracks.map((t, i) => {
              const active = !p.aside && i === p.index && t.id === p.current?.id;
              return (
                <li key={t.id} ref={active ? activeRef : undefined}>
                  <TrackRow track={t} active={active} playing={p.playing} onPlay={() => p.play(i)}>
                    <RowAction label="Ajouter à la file d'attente" path={PATHS.queue} onClick={() => p.enqueue(t)} />
                    <RowAction label="Retirer de la playlist" path={PATHS.remove} onClick={() => p.removeTrack(i)} />
                  </TrackRow>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

/** Le nom se modifie directement : cliquer, écrire, Entrée. */
function PlaylistName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [value, setValue] = useState(name);
  const commit = () => (value.trim() ? onRename(value) : setValue(name));
  return (
    <input
      aria-label="Nom de la playlist" value={value} onChange={(e) => setValue(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-full truncate rounded-sm bg-transparent px-2 py-1 font-bold -outline-offset-2 transition-colors hover:bg-white/8 focus:bg-white/12"
    />
  );
}

function Wave({ id, progress, duration, onSeek }: {
  id?: string; progress: number; duration: number; onSeek: (ratio: number) => void;
}) {
  const bars = useMemo(() => (id ? waveFor(id, BARS) : Array<number>(BARS).fill(0.12)), [id]);
  return (
    <div className="relative h-9 min-w-0 flex-1 lg:h-12">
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

function StepButton({ label, path, ...rest }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-label={label} {...rest}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-white/80 transition hover:text-white active:scale-95 disabled:cursor-default disabled:opacity-40"
    >
      <Icon path={path} />
    </button>
  );
}
