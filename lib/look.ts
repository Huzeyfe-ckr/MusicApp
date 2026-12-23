export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const PALETTES = [
  { night: "#12171b", sand: "#e3d6c1", accent: "#e0252f", glow: "#2b4a55" },
  { night: "#0e2a2f", sand: "#e9b9a0", accent: "#ff5a3c", glow: "#2f9a94" },
  { night: "#1d1630", sand: "#d9cfe8", accent: "#c0397b", glow: "#7a4fc0" },
  { night: "#15241b", sand: "#dfe0c0", accent: "#d9731a", glow: "#3f8a5a" },
  { night: "#101d38", sand: "#c9dbe6", accent: "#e8433f", glow: "#3a68c8" },
  { night: "#2a1316", sand: "#efcfae", accent: "#d43a2a", glow: "#c2503a" },
];

export const paletteFor = (id?: string) => (id ? PALETTES[hash(id) % PALETTES.length] : PALETTES[0]);

/** Onde décorative : YouTube ne donne pas accès au son, elle est donc dérivée de l'identifiant. */
export function waveFor(id: string, bars: number): number[] {
  let seed = hash(id) || 1;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const phase = rand() * 6;
  return Array.from({ length: bars }, (_, i) => {
    const swell = 0.55 + 0.45 * Math.sin(phase + (i / bars) * 11);
    return 0.12 + 0.88 * swell * (0.35 + 0.65 * rand());
  });
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Titre court pour le disque : sans l'artiste ni « (Official Video) », coupé s'il est trop long. */
export function trackName(title: string): string {
  const name = title
    .replace(/\s*[([][^)\]]*(official|officiel|video|vidéo|audio|lyric|paroles|clip|visuali[sz]er|remaster|4k|hd)[^)\]]*[)\]]/gi, "")
    .replace(/^.+?\s[-–—]\s+(?=\S)/, "")
    .trim() || title;
  return name.length > 44 ? `${name.slice(0, 43).trimEnd()}…` : name;
}
