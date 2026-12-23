"use client";

import { useEffect, useRef, useState } from "react";
import { useSpin } from "@/lib/useSpin";
import { cover, thumbnail } from "@/lib/youtube";

const PIVOT = { x: 372, y: 28 };
const NEEDLE = 105.2; // direction de la pointe vue du pivot, bras à 0°
const ARM_REST = -19;
const ARM_START = -14;
const ARM_END = 9;

const armAngleAt = (progress: number) => ARM_START + (ARM_END - ARM_START) * Math.min(Math.max(progress, 0), 1);
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Props = {
  id?: string;
  playing: boolean;
  progress: number;
  onDrop: (progress: number) => void;
  onLift: () => void;
};

export function Turntable({ id, playing, progress, onDrop, onLift }: Props) {
  const platterRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const recordRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(id);
  const swapping = shown !== id;

  useSpin(playing, platterRef, discRef);

  // Changement de morceau : l'ancien disque est soulevé, puis le nouveau est posé.
  useEffect(() => {
    if (shown === id) return;
    const record = recordRef.current;
    if (!record || !shown || reducedMotion()) {
      setShown(id);
      return;
    }
    const lift = record.animate(
      [{ transform: "none", opacity: 1 }, { transform: "translateY(-7%) scale(1.05)", opacity: 0 }],
      { duration: 380, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" },
    );
    lift.onfinish = () => {
      setShown(id);
      record.animate(
        [{ transform: "translateY(-7%) scale(1.05)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 560, easing: "cubic-bezier(.16,.8,.3,1)" },
      );
      lift.cancel();
    };
    return () => {
      lift.onfinish = null;
      lift.cancel();
    };
  }, [id, shown]);

  return (
    <div className="relative aspect-square w-full">
      <div className="absolute -inset-[1.6%] rounded-full bg-neutral-900 shadow-[0_40px_70px_-15px_#000000b0,0_10px_25px_#00000060]" />
      <div ref={platterRef} className="absolute -inset-[1.6%] rounded-full will-change-transform">
        <svg viewBox="0 0 400 400" className="size-full" aria-hidden>
          <circle cx="200" cy="200" r="197.5" fill="none" stroke="#c9ced2" strokeWidth="2.4" strokeDasharray="2.4 4.494" />
          <circle cx="200" cy="200" r="150" fill="none" stroke="#ffffff14" strokeWidth="60" strokeDasharray="1 6" />
        </svg>
      </div>

      <div ref={recordRef} className="absolute inset-0">
        <div ref={discRef} data-disc className="absolute inset-0 rounded-full bg-black will-change-transform">
          <div className="grooves absolute inset-[0.6%] rounded-full" />
          <div className="absolute inset-[31%] overflow-hidden rounded-full bg-accent ring-4 ring-black/70">
            {shown ? <Cover key={shown} id={shown} /> : <div className="absolute inset-[18%] rounded-full border border-white/50" />}
          </div>
          <div className="absolute inset-[48.6%] rounded-full bg-neutral-200 shadow-[inset_0_0_2px_#000]" />
        </div>
        {/* Le reflet vient de la lumière de la pièce : il ne tourne pas avec le disque. */}
        <div className="sheen pointer-events-none absolute inset-[0.6%] rounded-full" />
      </div>

      <Tonearm
        angle={playing && !swapping ? armAngleAt(progress) : ARM_REST}
        enabled={Boolean(id)}
        onRelease={(angle) => {
          if (angle < ARM_START - 1.5) onLift();
          else onDrop((angle - ARM_START) / (ARM_END - ARM_START));
        }}
      />
    </div>
  );
}

/** Pochette d'un morceau : la grande image de YouTube, ou la petite s'il n'y en a pas. */
export function Cover({ id }: { id: string }) {
  const [src, setSrc] = useState(cover(id));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className="size-full scale-[1.02] object-cover"
      // Sans grande image, YouTube renvoie une vignette grise de 120 px de large.
      onLoad={(e) => e.currentTarget.naturalWidth <= 120 && setSrc(thumbnail(id))}
      onError={() => setSrc(thumbnail(id))}
    />
  );
}

/** Le bras se prend à la souris ou au doigt. La barre du bas offre le même réglage au clavier. */
function Tonearm({ angle, enabled, onRelease }: { angle: number; enabled: boolean; onRelease: (angle: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const grab = useRef(0);
  const [drag, setDrag] = useState<number | null>(null);

  const pointerAngle = (e: React.PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 400 - PIVOT.x;
    const y = ((e.clientY - box.top) / box.height) * 400 - PIVOT.y;
    return (Math.atan2(y, x) * 180) / Math.PI - NEEDLE;
  };
  const shownAngle = drag ?? angle;

  return (
    <svg ref={svgRef} viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="metal" x1="0" x2="1">
          <stop offset="0" stopColor="#70757a" />
          <stop offset=".35" stopColor="#fbfcfd" />
          <stop offset=".6" stopColor="#b9bec3" />
          <stop offset="1" stopColor="#5d6267" />
        </linearGradient>
        <filter id="lift" x="-60%" y="-20%" width="220%" height="150%">
          <feDropShadow dx={drag === null ? 7 : 14} dy={drag === null ? 12 : 22} stdDeviation={drag === null ? 6 : 10} floodOpacity=".5" />
        </filter>
      </defs>
      <circle cx={PIVOT.x} cy={PIVOT.y} r="27" fill="#0d0f1059" stroke="#ffffff38" />
      <g
        data-arm
        filter="url(#lift)"
        style={{
          transform: `rotate(${shownAngle}deg)`,
          transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`,
          transition: drag === null ? "transform 800ms cubic-bezier(.4,0,.2,1)" : "none",
          touchAction: "none",
        }}
        className={enabled ? `pointer-events-auto ${drag === null ? "cursor-grab" : "cursor-grabbing"}` : ""}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = angle - pointerAngle(e);
          setDrag(angle);
        }}
        onPointerMove={(e) => {
          if (drag !== null) setDrag(Math.min(ARM_END, Math.max(ARM_REST, pointerAngle(e) + grab.current)));
        }}
        onPointerUp={() => {
          if (drag === null) return;
          setDrag(null);
          if (Math.abs(drag - angle) > 0.4) onRelease(drag);
        }}
        onPointerCancel={() => setDrag(null)}
      >
        <path d="M372 6 V180 Q372 208 354 226 L332 248" fill="none" stroke="transparent" strokeWidth="26" />
        <rect x="361" y="-22" width="22" height="30" rx="4" fill="#24272a" />
        <path d="M372 6 V180 Q372 208 354 226 L332 248" fill="none" stroke="url(#metal)" strokeWidth="8" strokeLinecap="round" />
        <g transform="translate(332 248) rotate(45)">
          <rect x="-22" y="-12" width="44" height="60" fill="transparent" />
          <rect x="-11" y="-4" width="22" height="42" rx="3" fill="#17191b" />
          <rect x="-11" y="24" width="22" height="3" fill="var(--accent)" />
          <rect x="11" y="4" width="9" height="3" rx="1.5" fill="#c9ced2" />
        </g>
      </g>
      <circle cx={PIVOT.x} cy={PIVOT.y} r="21" fill="#1d2022" />
      <circle cx={PIVOT.x} cy={PIVOT.y} r="14" fill="url(#metal)" />
      <circle cx={PIVOT.x} cy={PIVOT.y} r="5" fill="#2b2f32" />
    </svg>
  );
}
