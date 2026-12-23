"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clock, paletteFor, waveFor } from "@/lib/look";
import { usePlayer, type PlayerApi } from "@/lib/usePlayer";
import { useIdle, useView } from "@/lib/useView";
import { Deck } from "./Deck";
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

export function Player() {
  const p = usePlayer();
  const { view, toggleView } = useView();
  const deck = view === "deck";
  const idle = useIdle(deck);
  const progress = p.time.duration ? p.time.current / p.time.duration : 0;
  const palette = paletteFor(p.current?.id);
  const { toggle, step } = p;
  const canStep = p.queue.length > 0 || Boolean(p.active?.tracks.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, button, a, summary") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      if (e.code === "ArrowRight") step(1);
      if (e.code === "ArrowLeft") step(-1);
      if (e.key === "v") toggleView();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [toggle, step, toggleView]);

  return (
    <main
      className="stage relative flex min-h-dvh flex-col overflow-x-clip bg-night font-sans text-white lg:h-dvh lg:min-h-[640px] lg:overflow-hidden"
      style={{ "--night": palette.night, "--sand": palette.sand, "--accent": palette.accent, "--glow": palette.glow } as React.CSSProperties}
    >
      <div className={`absolute inset-0 overflow-hidden ${deck ? "hidden" : ""}`}>
        <Waves cx={90} cy={790} className="text-(--glow) opacity-55" />
      </div>
      <div className={`split absolute inset-0 hidden bg-sand ${deck ? "" : "lg:block"}`}>
        <Waves cx={1400} cy={20} className="text-accent opacity-20" />
      </div>

      {deck && <Deck p={p} progress={progress} idle={idle} onExit={toggleView} />}

      {/* Les deux vues partagent les mêmes éléments : déplacer le lecteur YouTube dans la page couperait la musique. */}
      <div className={deck ? "contents" : FULL.frame}>
        <section className={deck ? "hidden" : "order-3 flex min-h-0 flex-col lg:order-none lg:h-full"}>
          <p className="hidden text-lg font-bold lg:block">Platine</p>
          <div className="lg:mt-[5vh]">
            <h1 className="line-clamp-3 text-3xl leading-[1.02] sm:text-4xl font-extrabold tracking-tight text-balance break-words xl:text-5xl">
              {p.current ? (p.current.title ?? "Titre inconnu") : "Pose ta première playlist"}
            </h1>
            <p className="mt-3 text-lg text-white/70">
              {p.current ? p.current.artist : "Colle un lien YouTube Music et le disque se met à tourner."}
            </p>
          </div>
          <Lists p={p} />
        </section>

        <div className={deck ? "hidden" : FULL.record}>
          {!deck && <Turntable id={p.current?.id} playing={p.playing} progress={progress} onDrop={p.dropNeedle} onLift={p.pause} />}
        </div>

        {/* Sur mobile, la vidéo reste en haut et le panneau passe sous la liste : la section ne compte plus dans la mise en page. */}
        <section className={deck ? "contents" : FULL.side}>
          {/* Règles YouTube : lecteur toujours visible, au moins 200 × 200 px, rien par-dessus. */}
          <div
            ref={p.mountRef}
            className={`aspect-video min-h-[200px] shrink-0 overflow-hidden bg-black [&>iframe]:size-full ${deck ? "fixed right-4 bottom-4 z-20 w-[200px]" : FULL.video}`}
          />
          <div className={deck ? "hidden" : "contents"}><Sidebar p={p} /></div>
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

function Lists({ p }: { p: PlayerApi }) {
  const activeRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [p.index, p.active?.id]);

  return (
    <div className="tracks mt-6 max-h-[60dvh] min-h-0 overflow-y-auto lg:max-h-none lg:flex-1">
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
