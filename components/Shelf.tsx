"use client";

import { useEffect, useRef, useState } from "react";
import type { Playlist } from "@/lib/library";
import { paletteFor } from "@/lib/look";
import { Cover } from "./Turntable";
import { Icon, PATHS } from "./ui";

const VISIBLE = 7; // pochettes dessinées de chaque côté
const LEAVE_MS = 620;

/** Place d'une pochette selon sa distance à celle de devant. */
function placement(distance: number): string {
  const side = Math.max(-1, Math.min(1, distance));
  const x = side * 62 + (distance - side) * 19;
  return `translateX(${x}%) translateZ(${-Math.abs(side) * 130}px) rotateY(${side * -58}deg)`;
}

/** Les playlists comme des pochettes dans un bac de disquaire. */
export function Shelf({ playlists, activeId, onFront, onPick, onImport }: {
  playlists: Playlist[]; activeId?: string;
  onFront: (trackId?: string) => void; onPick: (playlist: Playlist) => void; onImport: () => void;
}) {
  const last = playlists.length - 1;
  const [position, setPosition] = useState(() => Math.max(0, playlists.findIndex((p) => p.id === activeId)));
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; from: number; id: number } | null>(null);
  const dragged = useRef(false);

  const front = Math.min(Math.max(Math.round(position), 0), Math.max(last, 0));
  const list = playlists[front];
  const go = (index: number) => setPosition(Math.min(Math.max(index, 0), last));

  const pick = () => {
    if (!list || leaving) return;
    if (!list.tracks.length) return onPick(list);
    setLeaving(true);
    setTimeout(() => onPick(list), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : LEAVE_MS);
  };

  const frontTrack = list?.tracks[0]?.id;
  useEffect(() => onFront(frontTrack), [frontTrack, onFront]);

  const actions = useRef({ go, pick, front });
  useEffect(() => { actions.current = { go, pick, front }; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, a, footer") || e.metaKey || e.ctrlKey || e.altKey) return;
      const { go, pick, front } = actions.current;
      if (e.key === "ArrowRight") go(front + 1);
      if (e.key === "ArrowLeft") go(front - 1);
      if (e.key === "Enter" && !(e.target as HTMLElement).closest("button")) pick();
    };
    addEventListener("keydown", onKey);

    // Une seule pochette par geste de pavé tactile, sinon tout le bac défile d'un coup.
    const box = boxRef.current;
    let quiet = 0;
    let busy = false;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!delta) return;
      e.preventDefault();
      clearTimeout(quiet);
      quiet = window.setTimeout(() => (busy = false), 120);
      if (busy || Math.abs(delta) < 8) return;
      busy = true;
      actions.current.go(actions.current.front + Math.sign(delta));
    };
    box?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      removeEventListener("keydown", onKey);
      box?.removeEventListener("wheel", onWheel);
      clearTimeout(quiet);
    };
  }, []);

  if (!list) {
    return (
      <div className="grid flex-1 place-content-center justify-items-center gap-5 py-16 text-center">
        <p className="text-xl font-bold">Ton étagère est vide.</p>
        <button type="button" onClick={onImport} className="h-11 cursor-pointer rounded-full bg-white px-5 font-bold text-neutral-900 active:scale-95">
          Importer une playlist
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[4dvh] py-6 lg:pb-[9dvh]">
      <div
        ref={boxRef}
        className="relative -mx-5 w-[100vw] touch-pan-y overflow-x-clip py-4 select-none [perspective:1100px]"
        onPointerDown={(e) => {
          press.current = { x: e.clientX, from: position, id: e.pointerId };
          dragged.current = false;
        }}
        onPointerMove={(e) => {
          const start = press.current;
          if (!start || (!dragged.current && Math.abs(e.clientX - start.x) < 8)) return;
          if (!dragged.current) {
            dragged.current = true;
            setDragging(true);
            e.currentTarget.setPointerCapture(start.id);
          }
          setPosition(Math.min(last + 0.3, Math.max(-0.3, start.from - (e.clientX - start.x) / 150)));
        }}
        onPointerUp={() => {
          press.current = null;
          setDragging(false);
          if (dragged.current) go(Math.round(position));
        }}
        onPointerCancel={() => {
          press.current = null;
          setDragging(false);
          go(Math.round(position));
        }}
        onClickCapture={(e) => {
          if (!dragged.current || e.detail === 0) return;
          dragged.current = false;
          e.stopPropagation();
        }}
      >
        <ul className="relative mx-auto aspect-square w-[min(40dvh,58vw)] lg:w-[min(calc(62dvh-160px),440px)] [transform-style:preserve-3d]">
          {playlists.map((p, i) => {
            const distance = i - position;
            if (Math.abs(distance) > VISIBLE) return null;
            const isFront = i === front;
            return (
              <li
                key={p.id}
                className={`absolute inset-0 [transform-style:preserve-3d] ${dragging ? "" : "transition-[transform,opacity] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"}`}
                style={{
                  transform: placement(distance),
                  zIndex: 100 - Math.round(Math.abs(distance) * 10),
                  opacity: leaving && !isFront ? 0 : Math.min(1, VISIBLE - Math.abs(distance)),
                }}
              >
                <div
                  aria-hidden
                  className={`absolute inset-[2%] rounded-full bg-black shadow-xl transition-[transform,opacity] ease-[cubic-bezier(.4,0,.2,1)] ${leaving && isFront ? "opacity-0 delay-[0ms,400ms] duration-[620ms,200ms]" : "duration-500"}`}
                  style={{ transform: !isFront || dragging ? "none" : leaving ? "translateX(92%) rotate(160deg)" : "translateX(24%)" }}
                >
                  <div className="grooves absolute inset-[0.6%] rounded-full" />
                  <div className="absolute inset-[34%] overflow-hidden rounded-full" style={{ background: paletteFor(p.tracks[0]?.id).accent }} />
                  <div className="sheen absolute inset-[0.6%] rounded-full" />
                </div>
                <button
                  type="button" tabIndex={isFront ? 0 : -1}
                  aria-label={isFront ? `Écouter ${p.name}` : `Voir ${p.name}`}
                  onClick={() => (isFront ? pick() : go(i))}
                  className="absolute inset-0 cursor-pointer overflow-hidden rounded-[3px] shadow-[0_24px_50px_-12px_#000000c0]"
                  style={{ background: paletteFor(p.tracks[0]?.id).glow }}
                >
                  {p.tracks[0] && <Cover key={p.tracks[0].id} id={p.tracks[0].id} />}
                  {/* Carton : tranche à gauche, trace ronde du disque, bords usés. */}
                  <span className="absolute inset-0 bg-[linear-gradient(90deg,#00000059,#ffffff30_1.2%,#00000024_2.4%,transparent_5%),radial-gradient(circle,transparent_61%,#ffffff14_62%,transparent_65%),linear-gradient(135deg,#ffffff1f,transparent_40%,#00000040)]" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex w-full max-w-xl items-center justify-between gap-4 lg:max-w-md">
        <ShelfArrow label="Pochette précédente" path={PATHS.back} disabled={front === 0} onClick={() => go(front - 1)} />
        <div className="min-w-0 text-center" aria-live="polite">
          <p className="truncate text-2xl font-extrabold lg:text-3xl">{list.name}</p>
          <p className="mt-1 text-white/70">{list.tracks.length} {list.tracks.length > 1 ? "titres" : "titre"}</p>
        </div>
        <ShelfArrow label="Pochette suivante" path={PATHS.forward} disabled={front === last} onClick={() => go(front + 1)} />
      </div>
    </div>
  );
}

function ShelfArrow({ label, path, ...rest }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-label={label} {...rest}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-95 disabled:cursor-default disabled:opacity-30"
    >
      <Icon path={path} />
    </button>
  );
}
