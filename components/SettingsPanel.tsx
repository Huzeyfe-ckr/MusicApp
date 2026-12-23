"use client";

import { useEffect, useState } from "react";
import { EDITION_IDS, EDITIONS } from "@/lib/editions";
import type { Settings } from "@/lib/useSettings";

type InstallEvent = Event & { prompt: () => Promise<void> };

export function SettingsPanel({ settings, onChange, onOpenDeck }: {
  settings: Settings; onChange: (patch: Partial<Settings>) => void; onOpenDeck: () => void;
}) {
  return (
    <>
      <fieldset>
        <legend className="font-bold">Édition de la vue platine</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {EDITION_IDS.map((id) => (
            <label key={id} className="cursor-pointer">
              <input type="radio" name="edition" checked={settings.edition === id} onChange={() => onChange({ edition: id })} className="peer sr-only" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={EDITIONS[id].thumb} alt="" width={200} height={200}
                className="aspect-square w-full rounded-sm object-cover ring-offset-2 ring-offset-sand transition peer-checked:ring-3 peer-checked:ring-neutral-900 peer-focus-visible:ring-3 peer-focus-visible:ring-accent"
              />
              <span className="mt-2 block text-sm leading-tight font-semibold">{EDITIONS[id].name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" onClick={onOpenDeck} className="mt-2 cursor-pointer py-1 font-semibold underline underline-offset-4">Ouvrir la vue platine</button>

      <Toggle
        label="Sons de la platine" detail="Le bras qui se pose, un léger craquement, le clic d'arrêt."
        checked={settings.sounds} onChange={(sounds) => onChange({ sounds })}
      />
      <Toggle
        label="Lumière du moment" detail="Claire en journée, dorée le soir, tamisée la nuit."
        checked={settings.light} onChange={(light) => onChange({ light })}
      />
      <Install />
    </>
  );
}

function Toggle({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="mt-4 flex cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-neutral-800">{detail}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-neutral-900/30 outline-offset-3 transition-colors peer-checked:bg-neutral-900 peer-focus-visible:outline-2 peer-focus-visible:outline-accent after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}

/** Chrome propose un vrai bouton d'installation. Safari demande de passer par son menu. */
function Install() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true);

  useEffect(() => {
    setInstalled(matchMedia("(display-mode: standalone)").matches);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => {
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  return (
    <div className="mt-5">
      <p className="font-bold">Installer l&apos;app</p>
      {event ? (
        <button
          type="button" onClick={() => { void event.prompt(); setEvent(null); }}
          className="mt-2 h-11 cursor-pointer rounded-full bg-neutral-900 px-5 font-bold text-white active:scale-95"
        >
          Installer Platine
        </button>
      ) : (
        <ul className="mt-1 grid gap-1 text-sm text-neutral-800">
          <li>Safari sur Mac : Fichier, puis Ajouter au Dock.</li>
          <li>iPhone : Partager, puis Sur l&apos;écran d&apos;accueil.</li>
          <li>Chrome : menu ⋮, puis Installer.</li>
        </ul>
      )}
    </div>
  );
}
