import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, BarChart3, Map, Palette, Swords } from "lucide-react";
import { Ledger } from "./components/Ledger";
import { Roadmap } from "./components/Roadmap";
import { Analytics } from "./components/Analytics";
import creatorFile from "../creator.txt?raw";
import textsFile from "../config/texts.ini?raw";
import { parseIni } from "./lib/config";
import { applyTheme } from "./lib/theme";
import { COPY, LANGS, detectLang, langMeta, saveLang, type Lang } from "./lib/i18n";
import { LanguageProvider, useLanguage } from "./lib/language";

type View = "home" | "bear" | "roadmap" | "analytics";

const THEMES = [
  { id: "rose", color: "#e11d48", label: "Rose" },
  { id: "amber", color: "#f59e0b", label: "Amber" },
  { id: "emerald", color: "#10b981", label: "Emerald" },
  { id: "sky", color: "#0ea5e9", label: "Sky" },
  { id: "violet", color: "#8b5cf6", label: "Violet" },
  { id: "indigo", color: "#6366f1", label: "Indigo" },
];

const creatorRaw = parseIni(creatorFile);
const texts = parseIni(textsFile);

const creator = {
  name: creatorRaw.name || "",
  server: creatorRaw.server || "",
  alliance: (creatorRaw.alliance || "").slice(0, 3).toUpperCase(),
  version: creatorRaw.version || "",
};

export default function App() {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  );
}

function AppInner() {
  const [view, setView] = useState<View>("home");
  const [theme, setTheme] = useState(THEMES[0].color);
  const [showTheme, setShowTheme] = useState(false);
  const { lang, setLang } = useLanguage();

  useEffect(() => {
    document.title = texts["site.title"] || texts["app.title"] || "Kingshot Tools";
    document.documentElement.style.setProperty("--color-primary", theme);
    const lightAccents = ["#f59e0b", "#10b981", "#0ea5e9"];
    document.documentElement.style.setProperty(
      "--color-primary-fg",
      lightAccents.includes(theme) ? "#0c0a09" : "#fafafa"
    );
  }, [theme]);

  function chooseLang(next: Lang) {
    setLang(next);
    const meta = langMeta(next);
    document.documentElement.dir = meta.dir;
  }

  return (
    <>
      <main className="mx-auto w-full max-w-xl px-4 py-8 pb-28 sm:py-12">
        {view === "home" && (
          <Home
            onNavigate={setView}
            theme={theme}
            setTheme={setTheme}
            showTheme={showTheme}
            setShowTheme={setShowTheme}
            lang={lang}
            onLang={chooseLang}
          />
        )}
        {view === "bear" && (
          <>
            <BackButton onClick={() => setView("home")} />
            <Ledger />
          </>
        )}
        {view === "roadmap" && (
          <>
            <BackButton onClick={() => setView("home")} />
            <Roadmap />
          </>
        )}
        {view === "analytics" && (
          <>
            <BackButton onClick={() => setView("home")} />
            <Analytics />
          </>
        )}
      </main>

      {(creator.name || creator.server || creator.alliance) && (
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/90 px-4 py-3 text-center text-sm text-muted backdrop-blur">
          {creator.name ? <span>Created by: {creator.name}</span> : null}
          {creator.name && (creator.server || creator.alliance) ? <span className="mx-2">·</span> : null}
          {creator.server || creator.alliance ? (
            <span>
              {creator.server ? `#${creator.server}` : ""}
              {creator.server && creator.alliance ? "  " : ""}
              {creator.alliance}
            </span>
          ) : null}
        </footer>
      )}
    </>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="mb-6 inline-flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-base font-medium text-fg hover:bg-surface-2 transition-colors"
    >
      <ArrowLeft className="h-5 w-5" />
      {texts["back.home"] || "Back to home"}
    </button>
  );
}

function Home({
  onNavigate,
  theme,
  setTheme,
  showTheme,
  setShowTheme,
  lang,
  onLang,
}: {
  onNavigate: (v: View) => void;
  theme: string;
  setTheme: (c: string) => void;
  showTheme: boolean;
  setShowTheme: (v: boolean) => void;
  lang: Lang;
  onLang: (l: Lang) => void;
}) {
  const t = COPY[lang];
  return (
    <div className="space-y-8">
      <header className="text-center">
        <div className="flex items-center justify-between">
          <div className="w-10" />
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {texts["app.title"] || "Kingshot Tools"}
          </h1>
          <button
            onClick={() => setShowTheme(!showTheme)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-2"
            aria-label="Theme"
          >
            <Palette className="h-5 w-5" style={{ color: theme }} />
          </button>
        </div>
        {creator.version && <p className="mt-1 text-sm text-muted">{creator.version}</p>}
        <p className="mt-2 text-muted">{texts["app.subtitle"] || "Tools & Analytics made Simple"}</p>

        <div className="mt-4 flex justify-center">
          <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
            <span className="text-muted">{t.language}</span>
            <select
              value={lang}
              onChange={(e) => onLang(e.target.value as Lang)}
              className="bg-transparent text-fg outline-none"
            >
              {LANGS.map((item) => (
                <option key={item.code} value={item.code} className="bg-surface text-fg">
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {showTheme && (
        <div className="flex flex-wrap justify-center gap-3">
          {THEMES.map((th) => (
            <button
              key={th.id}
              onClick={() => setTheme(th.color)}
              className={`h-10 w-10 rounded-full border-2 transition ${
                theme === th.color ? "border-fg scale-110" : "border-transparent"
              }`}
              style={{ background: th.color }}
              aria-label={th.label}
              title={th.label}
            />
          ))}
        </div>
      )}

      <div className="grid gap-4">
        <ToolCard
          title={texts["menu.bear.title"] || "Bear Hunt Formation"}
          description={texts["menu.bear.desc"] || ""}
          icon={<Swords className="h-6 w-6" />}
          onClick={() => onNavigate("bear")}
          badge={texts["menu.bear.badge"] || undefined}
        />
        <ToolCard
          title={texts["menu.roadmap.title"] || "Kingdom Roadmap"}
          description={texts["menu.roadmap.desc"] || ""}
          icon={<Map className="h-6 w-6" />}
          onClick={() => onNavigate("roadmap")}
          badge={texts["menu.roadmap.badge"] || undefined}
        />
        <ToolCard
          title={texts["menu.analytics.title"] || "Bear Hunt Analytics"}
          description={texts["menu.analytics.desc"] || ""}
          icon={<BarChart3 className="h-6 w-6" />}
          onClick={() => onNavigate("analytics")}
          badge={texts["menu.analytics.badge"] || undefined}
        />
      </div>
    </div>
  );
}

function ToolCard({
  title,
  description,
  icon,
  onClick,
  badge,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  onClick: () => void;
  badge?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-start gap-4 rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary/60 hover:bg-surface-2"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary group-hover:bg-primary/25">
        {icon}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-lg">{title}</h2>
          {badge && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
    </button>
  );
}
