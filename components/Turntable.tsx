"use client";

import { useEffect, useRef } from "react";
import { thumbnail } from "@/lib/youtube";

const FULL_SPEED = 200; // 33⅓ tours par minute, en degrés par seconde
const ARM_REST = -19;
const ARM_START = -14;
const ARM_END = 9;

export function Turntable({ id, playing, progress }: { id?: string; playing: boolean; progress: number }) {
  const discRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ angle: 0, speed: 0 });

  // Le disque prend et perd sa vitesse progressivement, comme un vrai plateau.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = playing ? FULL_SPEED : 0;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const m = motion.current;
      m.speed += (target - m.speed) * (1 - Math.exp(-dt * (playing ? 2.6 : 1.9)));
      m.angle = (m.angle + m.speed * dt) % 360;
      if (discRef.current) discRef.current.style.transform = `rotate(${m.angle}deg)`;
      if (playing || m.speed > 0.5) frame = requestAnimationFrame(tick);
      else m.speed = 0;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const started = playing || progress > 0;
  const armAngle = started ? ARM_START + (ARM_END - ARM_START) * Math.min(progress, 1) : ARM_REST;

  return (
    <div className="relative aspect-square w-full" aria-hidden>
      <div className="absolute inset-0 rounded-full bg-black shadow-[0_40px_70px_-15px_#000000b0,0_10px_25px_#00000060]" />
      <div ref={discRef} className="absolute inset-0 rounded-full will-change-transform">
        <div className="grooves absolute inset-[0.6%] rounded-full" />
        <div className="absolute inset-[31%] overflow-hidden rounded-full bg-accent ring-4 ring-black/70">
          {id ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={thumbnail(id)} alt="" className="size-full scale-[1.02] object-cover" />
          ) : (
            <div className="absolute inset-[18%] rounded-full border border-white/50" />
          )}
        </div>
        <div className="absolute inset-[48.6%] rounded-full bg-neutral-200 shadow-[inset_0_0_2px_#000]" />
      </div>

      <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="metal" x1="0" x2="1">
            <stop offset="0" stopColor="#70757a" />
            <stop offset=".35" stopColor="#fbfcfd" />
            <stop offset=".6" stopColor="#b9bec3" />
            <stop offset="1" stopColor="#5d6267" />
          </linearGradient>
          <filter id="lift" x="-60%" y="-20%" width="220%" height="150%">
            <feDropShadow dx="7" dy="12" stdDeviation="6" floodOpacity=".5" />
          </filter>
        </defs>
        <g
          filter="url(#lift)"
          style={{
            transform: `rotate(${armAngle}deg)`,
            transformOrigin: "372px 28px",
            transition: "transform 900ms cubic-bezier(.4,0,.2,1)",
          }}
        >
          <rect x="361" y="-22" width="22" height="30" rx="4" fill="#24272a" />
          <path d="M372 6 V180 Q372 208 354 226 L332 248" fill="none" stroke="url(#metal)" strokeWidth="8" strokeLinecap="round" />
          <g transform="translate(332 248) rotate(45)">
            <rect x="-11" y="-4" width="22" height="42" rx="3" fill="#17191b" />
            <rect x="-11" y="24" width="22" height="3" fill="var(--accent)" />
            <rect x="11" y="4" width="9" height="3" rx="1.5" fill="#c9ced2" />
          </g>
        </g>
        <circle cx="372" cy="28" r="21" fill="#1d2022" />
        <circle cx="372" cy="28" r="14" fill="url(#metal)" />
        <circle cx="372" cy="28" r="5" fill="#2b2f32" />
      </svg>
    </div>
  );
}
