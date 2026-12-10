import { useState, type ReactNode } from "react";
import { ArrowLeft, Map, Swords } from "lucide-react";
import { Ledger } from "./components/Ledger";
import { Roadmap } from "./components/Roadmap";

type View = "home" | "bear" | "roadmap";

export default function App() {
  const [view, setView] = useState<View>("home");

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 pb-24 sm:py-12 sm:pb-24">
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
    </main>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-fg transition-colors"
    >
      <ArrowLeft className="h-4 w-4" />
      Back to menu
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
          title="KS Bear Formation"
          description="Plan bear hunt marches, rally leaders, and troop ratios."
          icon={<Swords className="h-6 w-6" />}
          onClick={() => onNavigate("bear")}
        />
        <ToolCard
          title="Kingdom Roadmap"
          description="See your kingdom’s timeline: hero generations, Truegold, events, and more."
          icon={<Map className="h-6 w-6" />}
          onClick={() => onNavigate("roadmap")}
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
}: {
  title: string;
  description: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-start gap-4 rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary/60 hover:bg-surface-2"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary group-hover:bg-primary/25">
        {icon}
      </div>
      <div>
        <h2 className="font-semibold text-lg">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </button>
  );
}
