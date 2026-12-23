import type { Light } from "@/lib/useLight";
import { thumbnail, type Track } from "@/lib/youtube";

export const PATHS = {
  play: "M8 5v14l11-7z",
  pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  previous: "M6 5h2v14H6zM20 5v14L9 12z",
  next: "M16 5h2v14h-2zM4 5v14l11-7z",
  queue: "M4 6h12v2H4zM4 11h12v2H4zM4 16h7v2H4zM17 13h2v3h3v2h-3v3h-2v-3h-3v-2h3z",
  add: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z",
  remove: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z",
  deck: "M3 5h18v14H3zM5 7v10h14V7zM10 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM15.5 8.5h1.5v5.5l-1.5 1.5z",
  fullscreen: "M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z",
  check: "M9.5 17.6 4 12.1l1.4-1.4 4.1 4.1L18.6 5.7 20 7.1z",
  back: "M15.4 7.4 14 6l-6 6 6 6 1.4-1.4-4.6-4.6z",
  forward: "M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z",
  share: "M12 3l5 5-1.4 1.4L13 6.8V15h-2V6.8L8.4 9.4 7 8zM5 12h2v7h10v-7h2v9H5z",
} as const;

export function Icon({ path, className = "size-6" }: { path: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={`fill-current ${className}`} aria-hidden><path d={path} /></svg>;
}

export function RowAction({ label, path, onClick, disabled }: {
  label: string; path: string; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full opacity-60 transition hover:bg-current/10 hover:opacity-100 focus-visible:opacity-100 active:scale-95 disabled:cursor-default"
    >
      <Icon path={path} className="size-5" />
    </button>
  );
}

/** Une ligne de morceau. Les couleurs viennent du texte autour, pour servir sur fond sombre et clair. */
export function TrackRow({ track, active, playing, onPlay, children }: {
  track: Track; active?: boolean; playing?: boolean; onPlay: () => void; children?: React.ReactNode;
}) {
  const title = track.title ?? "Titre inconnu";
  return (
    <div className={`flex items-center rounded-sm pr-1 transition-colors ${active ? "bg-current/12" : "hover:bg-current/6"}`}>
      <button
        type="button" onClick={onPlay} aria-label={`Lire ${title}`} aria-current={active ? "true" : undefined}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-sm px-2 py-2 text-left -outline-offset-2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnail(track.id)} alt="" loading="lazy" className="size-10 shrink-0 rounded-sm bg-current/10 object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          <span className="block truncate text-sm opacity-70">{track.artist}</span>
        </span>
        {active && playing && <span className="size-2 shrink-0 rounded-full bg-accent" />}
      </button>
      {children}
    </div>
  );
}

/** Lumière de la pièce, posée sur le décor. À placer sous le lecteur YouTube, jamais dessus. */
export function RoomLight({ light }: { light: Light | null }) {
  if (!light) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 mix-blend-multiply" style={{ background: light.tint }} />
      <div
        className="absolute inset-0 mix-blend-soft-light"
        style={{ opacity: light.lamp * 2, background: "radial-gradient(circle at 32% 38%, #ffe3bd, #ffc99030 45%, #000000a0 95%)" }}
      />
    </div>
  );
}
