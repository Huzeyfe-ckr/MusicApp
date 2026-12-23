"use client";

import { useEffect, useRef, useState } from "react";
import { CARD, drawCard } from "@/lib/card";
import { EDITION_IDS, EDITIONS, type EditionId } from "@/lib/editions";
import { trackName } from "@/lib/look";
import type { Track } from "@/lib/youtube";

const button = "h-11 cursor-pointer rounded-full px-5 font-bold transition active:scale-95 disabled:cursor-default disabled:opacity-50";

/** Une image du morceau en cours, à enregistrer ou à envoyer. */
export function ShareCard({ track, edition }: { track: Track; edition: EditionId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState(edition);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState(false);
  const [canShare, setCanShare] = useState(false);

  // L'image est préparée d'avance : Safari n'ouvre le partage que juste après le clic.
  useEffect(() => {
    let cancelled = false;
    const canvas = document.createElement("canvas");
    setFile(null);
    setError(false);
    drawCard(canvas, track, style)
      .then(() => new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image vide."))), "image/png")))
      .then((blob) => {
        const shown = canvasRef.current;
        if (cancelled || !shown) return;
        shown.width = CARD.width;
        shown.height = CARD.height;
        shown.getContext("2d")!.drawImage(canvas, 0, 0);
        const slug = trackName(track.title ?? "morceau").normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
        const image = new File([blob], `platine-${slug || "morceau"}.png`, { type: "image/png" });
        setFile(image);
        setCanShare(Boolean(navigator.canShare?.({ files: [image] })));
      })
      .catch(() => !cancelled && setError(true));
    return () => { cancelled = true; };
  }, [track, style]);

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-8 py-6 lg:flex-row lg:gap-[5vw] lg:pt-[4vh]">
      <canvas
        ref={canvasRef} width={CARD.width} height={CARD.height} role="img" aria-label={`Carte de ${track.title ?? "ce morceau"}`}
        className="aspect-[4/5] w-full max-w-sm rounded-sm bg-white/8 shadow-2xl lg:h-full lg:w-auto lg:max-w-none"
      />
      <div className="w-full max-w-sm lg:self-start lg:pt-[8vh]">
        <h1 className="text-3xl font-extrabold tracking-tight">Partage ton vinyle</h1>
        <p className="mt-2 text-white/70">Une image du morceau en cours, prête pour une story ou un message.</p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Édition de la platine">
          {EDITION_IDS.map((id) => (
            <button
              key={id} type="button" aria-pressed={style === id} onClick={() => setStyle(id)}
              className={`h-10 cursor-pointer rounded-full px-4 font-semibold transition ${style === id ? "bg-white text-neutral-900" : "bg-white/12 hover:bg-white/20"}`}
            >
              {EDITIONS[id].name}
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {canShare && (
            <button
              type="button" disabled={!file} className={`${button} bg-accent`}
              onClick={() => file && navigator.share({ files: [file] }).catch(() => {})}
            >
              Partager
            </button>
          )}
          <button type="button" disabled={!file} onClick={download} className={`${button} ${canShare ? "bg-white/12 hover:bg-white/20" : "bg-accent"}`}>
            Enregistrer l&apos;image
          </button>
        </div>
        {error && <p role="alert" className="mt-4 font-semibold">L&apos;image n&apos;a pas pu être créée. Vérifie ta connexion, puis rouvre cette page.</p>}
      </div>
    </div>
  );
}
