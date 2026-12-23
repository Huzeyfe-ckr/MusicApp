import { DISC, editionOf, SCENE, TITLE_RADIUS } from "./editions";
import { trackName } from "./look";
import dust from "@/components/deck/dust.webp";
import type { Track } from "./youtube";

export const CARD = { width: 1080, height: 1350 };
const SCALE = CARD.height / 1500;
const LEFT = 300; // bord gauche du cadrage dans l'image de la platine

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error("Image introuvable."));
  image.src = src;
});

function curvedText(ctx: CanvasRenderingContext2D, text: string, radius: number, spacing: number) {
  const widths = [...text].map((c) => ctx.measureText(c).width + (c === " " ? spacing * 4 : spacing));
  let angle = -widths.reduce((a, b) => a + b, 0) / 2 / radius - 0.35;
  [...text].forEach((c, i) => {
    const half = widths[i] / 2 / radius;
    ctx.save();
    ctx.rotate(angle + half);
    ctx.textAlign = "center";
    ctx.fillText(c, 0, -radius);
    ctx.restore();
    angle += half * 2;
  });
}

/** Découpe un texte en lignes, avec « … » si tout ne tient pas. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= width) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  lines.push(line);
  const kept = lines.slice(0, max);
  if (lines.length > max) kept[max - 1] += "…";
  return kept.map((l) => {
    let cut = l;
    while (ctx.measureText(cut).width > width && cut.length > 2) cut = `${cut.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    return cut;
  });
}

/** Dessine la carte : la platine choisie, le titre écrit sur le disque, puis le morceau en bas. */
export async function drawCard(canvas: HTMLCanvasElement, track: Track, edition: string) {
  const look = editionOf(edition);
  const name = trackName(track.title ?? "Titre inconnu");
  const [deck, arm, specks] = await Promise.all([load(look.deck), load(look.arm), load(dust.src)]);
  await Promise.all([
    document.fonts.load("italic 300 35px Mali", `${name} ♡`),
    document.fonts.load('800 80px "Urbanist Variable"', name),
  ]);

  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.scale(SCALE, SCALE);
  ctx.translate(-LEFT, -40);
  ctx.drawImage(deck, 0, 0, SCENE.width, SCENE.height);
  ctx.drawImage(specks, DISC.x - DISC.r, DISC.y - DISC.r, DISC.r * 2, DISC.r * 2);
  ctx.save();
  ctx.translate(DISC.x, DISC.y);
  ctx.font = "italic 300 35px Mali";
  ctx.fillStyle = "#ecd9c3";
  curvedText(ctx, `${name} ♡`, TITLE_RADIUS, 5);
  ctx.restore();
  ctx.drawImage(arm, 0, 0, SCENE.width, SCENE.height);
  ctx.restore();

  const shade = ctx.createLinearGradient(0, 780, 0, CARD.height);
  shade.addColorStop(0, "rgb(12 8 6 / 0)");
  shade.addColorStop(0.45, "rgb(12 8 6 / .72)");
  shade.addColorStop(1, "rgb(12 8 6 / .94)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 780, CARD.width, CARD.height - 780);

  const width = CARD.width - 160;
  ctx.textBaseline = "alphabetic";
  ctx.font = '800 78px "Urbanist Variable"';
  const lines = wrap(ctx, name, width, 2);
  const artistY = CARD.height - 84;
  ctx.fillStyle = "#fff";
  lines.forEach((l, i) => ctx.fillText(l, 80, artistY - 66 - (lines.length - 1 - i) * 80));
  ctx.font = '500 40px "Urbanist Variable"';
  ctx.fillStyle = "rgb(255 255 255 / .78)";
  if (track.artist) ctx.fillText(wrap(ctx, track.artist, width - 200, 1)[0], 80, artistY);
  ctx.font = '700 34px "Urbanist Variable"';
  ctx.textAlign = "right";
  ctx.fillText("Platine", CARD.width - 80, artistY);
}
