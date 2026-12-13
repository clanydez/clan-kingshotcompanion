export type Lang = "en" | "es" | "pt" | "de" | "fr" | "ru" | "tr" | "id" | "th" | "vi" | "ja" | "ko" | "zh" | "ar";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "ru", label: "Русский" },
  { code: "tr", label: "Türkçe" },
  { code: "id", label: "Indonesia" },
  { code: "th", label: "ไทย" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "中文" },
  { code: "ar", label: "العربية" },
];

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem("ks-lang") as Lang | null;
    if (saved && LANGS.some((l) => l.code === saved)) return saved;
  } catch {}
  const nav = navigator.language.slice(0, 2) as Lang;
  return LANGS.some((l) => l.code === nav) ? nav : "en";
}

export function saveLang(lang: Lang) {
  try { localStorage.setItem("ks-lang", lang); } catch {}
}

export function langMeta(lang: Lang) {
  return { dir: lang === "ar" ? "rtl" : "ltr" };
}

// All UI strings. Add more languages by copying the "en" block.
export const COPY: Record<Lang, Record<string, string>> = {
  en: {
    // Site
    "site.title": "Kingshot Tools",
    "site.description": "Plan bear hunts, track kingdom progress, and view analytics.",
    // Menu
    "app.title": "Kingshot Tools",
    "app.subtitle": "Tools & Analytics made Simple",
    "menu.bear.title": "Bear Hunt Formation",
    "menu.bear.desc": "Plan bear hunt marches, rally leaders, and troop ratios.",
    "menu.bear.badge": "",
    "menu.roadmap.title": "Kingdom Roadmap",
    "menu.roadmap.desc": "See your kingdom’s timeline: hero generations, Truegold, events, and more.",
    "menu.roadmap.badge": "Work in Progress",
    "menu.analytics.title": "Bear Hunt Analytics",
    "menu.analytics.desc": "Upload StratForge JSON for the last 10 hunts.",
    "menu.analytics.badge": "Work in Progress",
    // Analytics
    "analytics.title": "Bear Hunt Analytics",
    "analytics.subtitle": "Upload StratForge JSON for last 10 hunt analytics",
    "analytics.upload": "Upload",
    "analytics.passwordPrompt": "Enter password to upload",
    "analytics.passwordPlaceholder": "Password",
    "analytics.unlock": "Unlock",
    "analytics.selectFile": "Select Hunt JSON file",
    "analytics.uploading": "Uploading…",
    "analytics.noData": "No data yet. Upload a JSON to generate stats.",
    "analytics.recentHunt": "Recent Hunt",
    "analytics.last5": "Last 5 Hunts",
    "analytics.last10": "Last 10 Hunts",
    "analytics.bothTraps": "Both",
    "analytics.trap": "Trap",
    "analytics.showing": "Showing:",
    "analytics.rallyLeaders": "Rally Leaders",
    "analytics.mostSkipped": "Most Skipped",
    "analytics.toJoin": "To Join",
    "analytics.allianceTotal": "Alliance Total",
    "analytics.damageRallies": "Damage & Rallies",
    "analytics.violationsCascades": "Violations & Cascades",
    "analytics.avgParticipants": "Average participants",
    "analytics.name": "Name",
    "analytics.damage": "Damage",
    "analytics.lead": "Lead",
    "analytics.joined": "Joined",
    "analytics.rallySkipped": "Rally Skipped",
    "analytics.wrongHero": "Wrong Hero",
    "analytics.huntsJoined": "Hunts Joined",
    "analytics.ralliesLed": "Rallies Led",
    // Nav
    "back.home": "Back to home",
    "language": "Language",
  },
  // Fallback: other languages use English for now.
  // Add real translations later by filling these objects.
  es: {},
  pt: {},
  de: {},
  fr: {},
  ru: {},
  tr: {},
  id: {},
  th: {},
  vi: {},
  ja: {},
  ko: {},
  zh: {},
  ar: {},
};

export function t(lang: Lang, key: string): string {
  return COPY[lang]?.[key] || COPY.en[key] || key;
}
