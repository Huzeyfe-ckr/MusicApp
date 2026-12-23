"use client";

import { useRef, useState } from "react";
import { DISC, editionOf, SCENE, TITLE_RADIUS } from "@/lib/editions";
import { trackName } from "@/lib/look";
import type { Light } from "@/lib/useLight";
import type { PlayerApi } from "@/lib/usePlayer";
import { useSpin } from "@/lib/useSpin";
import dustImage from "./deck/dust.webp";
import { Icon, PATHS, RoomLight } from "./ui";

const PIVOT = { x: 1466, y: 345 };
const TITLE_PATH = `M-${TITLE_RADIUS} 0A${TITLE_RADIUS} ${TITLE_RADIUS} 0 0 1 ${TITLE_RADIUS} 0A${TITLE_RADIUS} ${TITLE_RADIUS} 0 0 1 -${TITLE_RADIUS} 0`;
// Angles du bras par rapport à sa position dans l'image.
const REST = -21;
const START = -7;
const END = 16.5;

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const box = (x: number, y: number, w: number, h: number) => ({
  left: pct(x, SCENE.width), top: pct(y, SCENE.height), width: pct(w, SCENE.width), height: pct(h, SCENE.height),
});

/** La platine seule, en gros plan. Tout se fait sur l'objet : le disque met en pause, le bras choisit le passage. */
export function Deck({ p, progress, idle, edition, light, onDrop, onExit }: {
  p: PlayerApi; progress: number; idle: boolean; edition: string; light: Light | null;
  onDrop: (progress: number) => void; onExit: () => void;
}) {
  const look = editionOf(edition);
  const spinRef = useRef<HTMLDivElement>(null);
  const press = useRef<number | null>(null);
  const swiped = useRef(false);
  useSpin(p.playing, spinRef);

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };
  const fade = `transition-opacity duration-700 focus-within:opacity-100 ${idle ? "opacity-0" : ""}`;

  return (
    <div className="absolute inset-0 overflow-hidden select-none" style={{ background: look.base }}>
      <div className="scene">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={look.deck} alt="" draggable={false} className="absolute size-full max-w-none" />

        <div
          ref={spinRef} data-disc aria-hidden className="absolute will-change-transform"
          style={box(DISC.x - DISC.r, DISC.y - DISC.r, DISC.r * 2, DISC.r * 2)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dustImage.src} alt="" draggable={false} className="absolute size-full" />
          <svg viewBox="-727 -727 1454 1454" className="absolute size-full">
            <path id="title-path" d={TITLE_PATH} fill="none" />
            {p.current?.title && (
              <text key={p.current.id} className="disc-title" fontSize="35" letterSpacing="5" wordSpacing="16" fill="#ecd9c3">
                <textPath href="#title-path" startOffset="32%">{trackName(p.current.title)} ♡</textPath>
              </text>
            )}
          </svg>
        </div>

        <button
          type="button" aria-label={p.playing ? "Pause" : "Lecture"} disabled={!p.current}
          className="absolute cursor-pointer touch-none rounded-full disabled:cursor-default"
          style={box(DISC.x - DISC.r, DISC.y - DISC.r, DISC.r * 2, DISC.r * 2)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            press.current = e.clientX;
            swiped.current = false;
          }}
          onPointerUp={(e) => {
            const moved = press.current === null ? 0 : e.clientX - press.current;
            press.current = null;
            swiped.current = Math.abs(moved) > 50;
            if (swiped.current) p.step(moved < 0 ? 1 : -1);
          }}
          onClick={(e) => {
            // Après un glissement, la souris envoie aussi un clic : il ne doit pas mettre en pause.
            if (swiped.current && e.detail > 0) swiped.current = false;
            else p.toggle();
          }}
        />

        <Arm
          image={look.arm}
          angle={p.playing ? START + (END - START) * Math.min(progress, 1) : REST}
          enabled={Boolean(p.current)}
          onRelease={(angle) => (angle < START - 3 ? p.pause() : onDrop((angle - START) / (END - START)))}
        />
      </div>
      <RoomLight light={light} />

      <div className={`absolute inset-x-0 top-0 flex justify-between px-4 pt-3 ${fade}`}>
        <button type="button" onClick={onExit} className="cursor-pointer rounded-full bg-black/55 px-4 py-2 font-semibold transition-colors hover:bg-black/75">
          Vue complète
        </button>
        <button
          type="button" aria-label="Plein écran" title="Plein écran" onClick={fullscreen}
          className="grid size-10 cursor-pointer place-items-center rounded-full bg-black/55 transition-colors hover:bg-black/75"
        >
          <Icon path={PATHS.fullscreen} className="size-5" />
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-4 top-16 text-sm sm:top-auto sm:right-auto sm:bottom-4 sm:max-w-[min(24rem,calc(100vw-250px))]">
        <p role="status" className="rounded-lg bg-black/70 px-4 py-3 font-semibold empty:hidden">
          {p.message ?? (p.current ? null : "Aucun disque. Importe une playlist dans la vue complète.")}
        </p>
        {p.current && (
          <p className={`mt-2 rounded-lg bg-black/55 px-4 py-3 ${fade}`}>
            Clique sur le disque pour lire ou mettre en pause, glisse dessus pour changer de morceau. Déplace le bras pour choisir le passage.
          </p>
        )}
      </div>
    </div>
  );
}

function Arm({ image, angle, enabled, onRelease }: { image: string; angle: number; enabled: boolean; onRelease: (angle: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const grab = useRef(0);
  const [drag, setDrag] = useState<number | null>(null);

  const pointerAngle = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    const unit = r.width / SCENE.width;
    const a = Math.atan2(e.clientY - r.top - PIVOT.y * unit, e.clientX - r.left - PIVOT.x * unit);
    return ((a * 180) / Math.PI + 360) % 360;
  };

  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0" aria-hidden>
      <div
        data-arm className="absolute inset-0 will-change-transform"
        style={{
          transform: `rotate(${drag ?? angle}deg)`,
          transformOrigin: `${pct(PIVOT.x, SCENE.width)} ${pct(PIVOT.y, SCENE.height)}`,
          transition: drag === null ? "transform 1100ms cubic-bezier(.45,0,.2,1)" : "none",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} className="absolute size-full max-w-none" />
        <div
          className={`absolute touch-none ${enabled ? `pointer-events-auto ${drag === null ? "cursor-grab" : "cursor-grabbing"}` : ""}`}
          style={{ ...box(PIVOT.x, PIVOT.y - 75, 1130, 150), transform: "rotate(120.5deg)", transformOrigin: "0 50%" }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = angle - pointerAngle(e);
            setDrag(angle);
          }}
          onPointerMove={(e) => {
            if (drag !== null) setDrag(Math.min(END, Math.max(REST, pointerAngle(e) + grab.current)));
          }}
          onPointerUp={() => {
            if (drag === null) return;
            setDrag(null);
            if (Math.abs(drag - angle) > 0.4) onRelease(drag);
          }}
          onPointerCancel={() => setDrag(null)}
        />
      </div>
    </div>
  );
}
