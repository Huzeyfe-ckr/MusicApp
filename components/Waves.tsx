// Bandes ondulées qui s'étalent depuis un coin. Leur couleur suit le morceau.
function band(cx: number, cy: number, radius: number, phase: number): string {
  const steps = 180;
  const points = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const r = radius * (1 + 0.1 * Math.sin(a * 5 + phase) + 0.05 * Math.sin(a * 9 - phase));
    return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

const RADII = [860, 700, 545, 395, 250, 115];

export function Waves({ cx, cy, className }: { cx: number; cy: number; className: string }) {
  return (
    <svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 size-full ${className}`} aria-hidden>
      {RADII.map((r, i) => <path key={r} d={band(cx, cy, r, i * 0.45)} fill="currentColor" fillOpacity={0.35} />)}
    </svg>
  );
}
