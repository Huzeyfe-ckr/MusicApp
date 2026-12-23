import type { NextConfig } from "next";

// Sur GitHub Pages, le site est servi depuis /<nom-du-dépôt>.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const config: NextConfig = {
  output: "export",
  basePath,
  devIndicators: false,
};

export default config;
