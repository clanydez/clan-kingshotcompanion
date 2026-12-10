import { useState } from "react";
import { Calendar, Castle, Crown, PawPrint, Sparkles, Users, MapPin } from "lucide-react";

// Placeholder milestones — later these will be calculated from kingdom open date + rules
const PLACEHOLDER_MILESTONES = [
  { day: 0, name: "Gen 1 Heroes", category: "heroes", icon: Crown },
  { day: 14, name: "Plains Fog Clears", category: "map", icon: MapPin },
  { day: 47, name: "Gen 2 Heroes", category: "heroes", icon: Crown },
  { day: 54, name: "First Castle Battle", category: "battles", icon: Castle },
  { day: 55, name: "Gen 1 Pets", category: "pets", icon: PawPrint },
  { day: 70, name: "Age of Truegold (TG 1–3)", category: "truegold", icon: Sparkles },
  { day: 110, name: "Gen 3 Heroes + Masters", category: "heroes", icon: Crown },
  { day: 152, name: "Truegold 5 + Crucible", category: "truegold", icon: Sparkles },
  { day: 197, name: "Gen 4 Heroes", category: "heroes", icon: Crown },
  { day: 222, name: "War Academy (T11)", category: "features", icon: Users },
];

export function Roadmap() {
  const [kingdom, setKingdom] = useState("");
  const [submitted, setSubmitted] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = kingdom.trim();
    if (cleaned) setSubmitted(cleaned);
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Kingdom Roadmap</h1>
        <p className="mt-1 text-muted">
          Track hero generations, Truegold stages, pets, and major events for your kingdom.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          placeholder="Enter kingdom number (e.g. 1234)"
          value={kingdom}
          onChange={(e) => setKingdom(e.target.value)}
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-fg placeholder:text-muted/60 focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl bg-primary px-5 py-3 font-medium text-primary-fg hover:bg-primary/90 transition"
        >
          View
        </button>
      </form>

      {submitted ? (
        <section className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted">Kingdom</p>
                <p className="text-xl font-semibold">K{submitted}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted">Status</p>
                <p className="text-sm text-primary">Timeline preview</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Exact dates will be calculated from open date and kingdom optimizations (coming soon).
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Milestones</h2>
            <ol className="relative space-y-4 border-l border-border pl-6">
              {PLACEHOLDER_MILESTONES.map((m, i) => {
                const Icon = m.icon;
                return (
                  <li key={i} className="relative">
                    <span className="absolute -left-[29px] flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 border border-border text-primary">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="rounded-xl border border-border bg-surface px-4 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-medium">{m.name}</span>
                        <span className="text-xs text-muted whitespace-nowrap">Day {m.day}</span>
                      </div>
                      <p className="mt-0.5 text-xs capitalize text-muted">{m.category}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">Enter a kingdom number to preview its roadmap.</p>
        </div>
      )}
    </div>
  );
}
