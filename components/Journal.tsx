"use client";

import { useEffect, useState } from "react";
import { duration, monthKey, readJournal, summarize, type JournalData } from "@/lib/journal";
import type { Track } from "@/lib/youtube";
import { Icon, PATHS, TrackRow } from "./ui";

const TOP = 8;

const shift = (key: string, by: number) => {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
};
const monthName = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  const text = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return text[0].toUpperCase() + text.slice(1);
};

/** Carnet d'écoute : le bilan d'un mois, calculé dans le navigateur. */
export function Journal({ currentId, playing, onPlay }: { currentId?: string; playing: boolean; onPlay: (track: Track) => void }) {
  const [data, setData] = useState<JournalData>({});
  const [key, setKey] = useState(() => monthKey(new Date()));

  useEffect(() => {
    const refresh = () => setData(readJournal());
    refresh();
    const timer = setInterval(refresh, 5_000);
    return () => clearInterval(timer);
  }, []);

  const today = monthKey(new Date());
  const first = Object.keys(data).sort()[0] ?? today;
  const { tracks, artists, plays, seconds, days } = summarize(data[key]);
  const top = tracks.filter((t) => t.plays > 0).slice(0, TOP);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-8 py-6 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,min(24vw,340px))] lg:grid-rows-[minmax(0,1fr)] lg:gap-[3vw] lg:pt-[5vh]">
      <section className="flex min-w-0 flex-col">
        <div className="-ml-2 flex items-center">
          <MonthArrow label="Mois précédent" path={PATHS.back} disabled={key <= first} onClick={() => setKey(shift(key, -1))} />
          <h1 className="px-1 text-xl font-bold">{monthName(key)}</h1>
          <MonthArrow label="Mois suivant" path={PATHS.forward} disabled={key >= today} onClick={() => setKey(shift(key, 1))} />
        </div>
        {seconds > 0 ? (
          <>
            <p className="mt-5 text-5xl leading-none font-extrabold tracking-tight xl:text-6xl">{duration(seconds)}</p>
            <p className="mt-3 text-lg text-white/70">
              d&apos;écoute{plays > 0 && `, ${plays} ${plays > 1 ? "morceaux joués" : "morceau joué"}`}
            </p>
            <Days key={key} month={key} days={days} />
          </>
        ) : (
          <p className="mt-5 max-w-md text-lg text-white/70">
            Rien à raconter pour ce mois. Lance un disque : le carnet note tes écoutes tout seul, dans ce navigateur.
          </p>
        )}
      </section>

      <section className="flex min-h-0 min-w-0 flex-col">
        {seconds > 0 && (
          <>
            <h2 className="px-2 text-lg font-bold">Les plus joués</h2>
            {top.length === 0 && <p className="mt-2 px-2 text-white/70">Un morceau compte à partir de 30 secondes d&apos;écoute.</p>}
            <ol className="tracks mt-2 min-h-0 overflow-y-auto">
              {top.map((t) => (
                <li key={t.id}>
                  <TrackRow track={t} active={t.id === currentId} playing={playing} onPlay={() => onPlay({ id: t.id, title: t.title, artist: t.artist })}>
                    <span className="px-2 text-sm text-white/70 tabular-nums">{t.plays} fois</span>
                  </TrackRow>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      {/* La vidéo occupe le bas de cette colonne sur ordinateur. */}
      <section className="min-w-0 lg:pb-[260px]">
        {artists.length > 0 && (
          <>
            <h2 className="text-lg font-bold">Artistes</h2>
            <ol className="mt-3 grid gap-2">
              {artists.slice(0, 5).map((a) => (
                <li key={a.name} className="flex justify-between gap-4">
                  <span className="truncate font-semibold">{a.name}</span>
                  <span className="shrink-0 text-white/70 tabular-nums">{duration(a.seconds)}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}

/** Temps d'écoute par jour du mois. */
function Days({ month, days }: { month: string; days: Record<string, number> }) {
  const [shown, setShown] = useState<number | null>(null);
  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const list = Array.from({ length: count }, (_, i) => ({ day: i + 1, seconds: days[i + 1] ?? 0 }));
  const max = Math.max(...list.map((d) => d.seconds));
  const best = list.find((d) => d.seconds === max)!;
  const picked = list[(shown ?? best.day) - 1];
  const dayName = new Date(y, m - 1, picked.day).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" });

  return (
    <figure className="mt-8 lg:mt-auto lg:pb-6">
      <figcaption>
        <span className="font-bold">{duration(picked.seconds)}</span>{" "}
        <span className="text-white/70">{shown === null ? `${dayName}, ta plus grosse journée` : dayName}</span>
      </figcaption>
      <div aria-hidden className="mt-3 flex h-32 border-b border-white/25" onPointerLeave={() => setShown(null)}>
        {list.map((d) => (
          <div
            key={d.day} onPointerEnter={() => setShown(d.day)} onPointerDown={() => setShown(d.day)}
            className="flex h-full flex-1 items-end justify-center px-px"
          >
            <div
              className={`w-full max-w-6 rounded-t-[4px] transition-colors ${d.day === picked.day ? "bg-white" : "bg-white/45"}`}
              style={{ height: d.seconds ? `max(3px, ${(d.seconds / max) * 100}%)` : 0 }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex text-sm text-white/70 tabular-nums">
        {list.map((d) => <span key={d.day} className="flex w-0 flex-1 justify-center">{d.day === 1 || d.day % 5 === 0 ? d.day : ""}</span>)}
      </div>
      <table className="sr-only">
        <caption>Temps d&apos;écoute par jour</caption>
        <tbody>{list.filter((d) => d.seconds).map((d) => <tr key={d.day}><th scope="row">{d.day}</th><td>{duration(d.seconds)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

function MonthArrow({ label, path, ...rest }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-label={label} {...rest}
      className="grid size-10 cursor-pointer place-items-center rounded-full transition hover:bg-white/10 active:scale-95 disabled:cursor-default disabled:opacity-30"
    >
      <Icon path={path} />
    </button>
  );
}
