import type { Metadata } from "next";
import "@fontsource-variable/urbanist";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platine",
  description: "Tes playlists YouTube Music sur une platine vinyle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
