import champagneArm from "@/components/deck/arm.webp";
import champagneDeck from "@/components/deck/deck.webp";
import champagneThumb from "@/components/deck/thumb.webp";
import noirArm from "@/components/deck/noir-arm.webp";
import noirDeck from "@/components/deck/noir-deck.webp";
import noirThumb from "@/components/deck/noir-thumb.webp";
import noyerArm from "@/components/deck/noyer-arm.webp";
import noyerDeck from "@/components/deck/noyer-deck.webp";
import noyerThumb from "@/components/deck/noyer-thumb.webp";

/** `base` s'affiche le temps que l'image arrive. */
export const EDITIONS = {
  champagne: { name: "Champagne", deck: champagneDeck.src, arm: champagneArm.src, thumb: champagneThumb.src, base: "#a58a75" },
  noir: { name: "Noir et laiton", deck: noirDeck.src, arm: noirArm.src, thumb: noirThumb.src, base: "#1c1917" },
  noyer: { name: "Noyer", deck: noyerDeck.src, arm: noyerArm.src, thumb: noyerThumb.src, base: "#5a3a26" },
} as const;

export type EditionId = keyof typeof EDITIONS;
export const EDITION_IDS = Object.keys(EDITIONS) as EditionId[];
export const editionOf = (id: string) => EDITIONS[id as EditionId] ?? EDITIONS.champagne;

// Repères communs aux images des platines (2000 × 1620).
export const SCENE = { width: 2000, height: 1620 };
export const DISC = { x: 613, y: 772, r: 727 };
export const TITLE_RADIUS = 291;
