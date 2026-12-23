import { useEffect, useRef, type RefObject } from "react";

const FULL_SPEED = 200; // 33⅓ tours par minute, en degrés par seconde

/** Fait tourner des éléments comme un vrai plateau : la vitesse monte et retombe progressivement. */
export function useSpin(playing: boolean, ...targets: RefObject<HTMLElement | null>[]) {
  const motion = useRef({ angle: 0, speed: 0 });
  const targetsRef = useRef(targets);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const goal = playing ? FULL_SPEED : 0;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const m = motion.current;
      m.speed += (goal - m.speed) * (1 - Math.exp(-dt * (playing ? 2.6 : 1.9)));
      m.angle = (m.angle + m.speed * dt) % 360;
      for (const { current } of targetsRef.current) if (current) current.style.transform = `rotate(${m.angle}deg)`;
      if (playing || m.speed > 0.5) frame = requestAnimationFrame(tick);
      else m.speed = 0;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
}
