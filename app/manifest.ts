import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const base = process.env.PAGES_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: `${base}/`,
    name: "Platine",
    short_name: "Platine",
    description: "Tes playlists YouTube Music sur une platine vinyle.",
    lang: "fr",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    background_color: "#12171b",
    theme_color: "#000000",
    icons: [
      { src: `${base}/icons/192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icons/512.png`, sizes: "512x512", type: "image/png" },
      { src: `${base}/icons/maskable.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
