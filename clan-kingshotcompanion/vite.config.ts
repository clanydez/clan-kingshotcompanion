import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";

function parseIni(raw: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    values[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return values;
}

function configMetaPlugin(): Plugin {
  return {
    name: "config-meta",
    transformIndexHtml(html) {
      const configPath = path.resolve(__dirname, "config/texts.ini");
      let cfg: Record<string, string> = {};
      try {
        cfg = parseIni(fs.readFileSync(configPath, "utf-8"));
      } catch {
        // fall back to placeholders
      }
      const title = cfg["site.title"] || "Kingshot Tools";
      const desc = cfg["site.description"] || "Kingshot tools";
      const color = cfg["site.themeColor"] || "#10080a";
      return html
        .replace(/%SITE_TITLE%/g, title)
        .replace(/%SITE_DESCRIPTION%/g, desc)
        .replace(/%SITE_THEME_COLOR%/g, color);
    },
  };
}

export default defineConfig({
  plugins: [react(), configMetaPlugin()],
});
