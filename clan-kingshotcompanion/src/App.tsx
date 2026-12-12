import { useState, type ReactNode } from "react";
import { ArrowLeft, BarChart3, Map, Swords } from "lucide-react";
import { Ledger } from "./components/Ledger";
import { Roadmap } from "./components/Roadmap";
import { Analytics } from "./components/Analytics";
import creatorFile from "../creator.txt?raw";

type View = "home" | "bear" | "roadmap" | "analytics";

function readCreator(raw: string) {
  const values: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    values[trimmed.slice(0, eq).trim().toLowerCase()] = trimmed.slice(eq + 1).trim();
  }
  return {
    name: values.name || "",
    server: values.server || "",
    alliance: (values.alliance || "").slice(0, 3).toUpperCase(),
  };
}

const creator = readCreator(creatorFile);

export default function App() {
  const [view, setView] = useState<View>("home");

  return (
    <>
      <main className="mx-auto w-full max-w-xl px-4 py-8 pb-28 sm:py-12 sm:pb-28">
        {view === "home" && <Home onNavigate={setView} />}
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
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/95 px-4 py-3 text-center text-sm text-muted backdrop-blur">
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
      Back to home
    </button>
  );
}

function Home({ onNavigate }: { onNavigate: (v: View) => void }) {
  return (
    <div className="space-y-8">
      <header className="text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Kingshot Tools
        </h1>
        <p className="mt-2 text-muted">Choose a tool to get started</p>
      </header>

      <div className="grid gap-4">
        <ToolCard
          title="Bear Hunt Formation"
          description="Plan bear hunt marches, rally leaders, and troop ratios."
          icon={<Swords className="h-6 w-6" />}
          onClick={() => onNavigate("bear")}
        />
        <ToolCard
          title="Kingdom Roadmap"
          description="See your kingdom’s timeline: hero generations, Truegold, events, and more."
          icon={<Map className="h-6 w-6" />}
          onClick={() => onNavigate("roadmap")}
          badge="Work in Progress"
        />
        <ToolCard
          title="Bear Hunt Analytics"
          description="Analytics and insights for bear hunts. Coming soon."
          icon={<BarChart3 className="h-6 w-6" />}
          onClick={() => onNavigate("analytics")}
          badge="Work in Progress"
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
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </button>
  );
}
