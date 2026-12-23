import type { Metadata, Viewport } from "next";
import "@fontsource-variable/urbanist";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platine",
  description: "Tes playlists YouTube Music sur une platine vinyle.",
  appleWebApp: { capable: true, title: "Platine", statusBarStyle: "black" },
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
