import { useEffect, useState } from "react";
import { Calendar, Castle, Crown, PawPrint, Sparkles, Users, MapPin, Loader2, AlertCircle } from "lucide-react";

type Milestone = {
  day: number;
  name: string;
  category: string;
  icon: typeof Crown;
  fixed: boolean; // true = exact for every kingdom
};

const MILESTONES: Milestone[] = [
  { day: 0, name: "Gen 1 Heroes", category: "heroes", icon: Crown, fixed: true },
  { day: 4, name: "Sanctuary Battle Sign-ups", category: "battles", icon: Castle, fixed: true },
  { day: 7, name: "First Sanctuary Battle", category: "battles", icon: Castle, fixed: true },
  { day: 14, name: "Plains Fog Clears", category: "map", icon: MapPin, fixed: true },
  { day: 38, name: "Fertile Land Fog Clears", category: "map", icon: MapPin, fixed: true },
  { day: 45, name: "Alliance Resource Exchange", category: "features", icon: Users, fixed: true },
  { day: 47, name: "Gen 2 Heroes (approx.)", category: "heroes", icon: Crown, fixed: false },
  { day: 54, name: "First Castle Battle", category: "battles", icon: Castle, fixed: true },
  { day: 55, name: "Gen 1 Pets (approx.)", category: "pets", icon: PawPrint, fixed: false },
  { day: 70, name: "Age of Truegold (TG 1–3)", category: "truegold", icon: Sparkles, fixed: true },
  { day: 72, name: "Gen 2 Pets (approx.)", category: "pets", icon: PawPrint, fixed: false },
  { day: 110, name: "Gen 3 Heroes + Masters (approx.)", category: "heroes", icon: Crown, fixed: false },
  { day: 152, name: "Truegold 5 + Crucible (approx.)", category: "truegold", icon: Sparkles, fixed: false },
  { day: 197, name: "Gen 4 Heroes (approx.)", category: "heroes", icon: Crown, fixed: false },
  { day: 222, name: "War Academy / T11 (approx.)", category: "features", icon: Users, fixed: false },
];

type KingdomData = {
  kingdomId: number;
  openTime: string;
};

async function fetchKingdom(kingdomId: string): Promise<KingdomData | null> {
  const res = await fetch(`https://kingshot.net/api/kingdom-tracker?kingdomId=${encodeURIComponent(kingdomId)}`);
  if (!res.ok) throw new Error("API request failed");
  const json = await res.json();
  const servers = json?.data?.servers;
  if (!Array.isArray(servers) || servers.length === 0) return null;
  return servers[0];
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function Roadmap() {
  const [kingdom, setKingdom] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<KingdomData | null>(null);

  useEffect(() => {
    if (!submitted) {
      setData(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);

    fetchKingdom(submitted)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          setError("Kingdom not found. It may be very new or the number is incorrect.");
        } else {
          setData(result);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not reach the timeline API. Try again in a moment.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [submitted]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = kingdom.trim();
    if (cleaned) setSubmitted(cleaned);
  }

  const openDate = data ? new Date(data.openTime) : null;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Kingdom Roadmap</h1>
        <p className="mt-1 text-muted">
          Accurate dates for fixed milestones, calculated from your kingdom’s open date.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          placeholder="Enter kingdom number (e.g. 2671)"
          value={kingdom}
          onChange={(e) => setKingdom(e.target.value)}
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-fg placeholder:text-muted/60 focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-primary px-5 py-3 font-medium text-primary-fg hover:bg-primary/90 transition disabled:opacity-60"
        >
          {loading ? "Loading…" : "View"}
        </button>
      </form>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          Fetching kingdom data…
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-danger/40 bg-surface p-4 text-danger">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {data && openDate && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Kingdom</p>
                <p className="text-xl font-semibold">K{data.kingdomId}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted">Opened</p>
                <p className="text-sm font-medium">{formatDate(openDate)}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Fixed milestones are exact. Approximate ones (later generations, Truegold 5+, War Academy) can shift due to kingdom group releases and optimizations.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wider text-muted">Milestones</h2>
            <ol className="relative space-y-4 border-l border-border pl-6">
              {MILESTONES.map((m, i) => {
                const Icon = m.icon;
                const date = addDays(openDate, m.day);
                return (
                  <li key={i} className="relative">
                    <span className="absolute -left-[29px] flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 border border-border text-primary">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="rounded-xl border border-border bg-surface px-4 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-medium">{m.name}</span>
                        <span className="text-xs text-muted whitespace-nowrap">
                          {formatDate(date)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <p className="text-xs capitalize text-muted">{m.category}</p>
                        <span className={`text-[10px] uppercase tracking-wide ${m.fixed ? "text-primary" : "text-muted"}`}>
                          {m.fixed ? "Exact" : "Approx"}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="text-center text-xs text-muted">
            Data source: kingshot.net public API · Open date is UTC
          </p>
        </section>
      )}

      {!submitted && !loading && (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">Enter a kingdom number to see its roadmap.</p>
        </div>
      )}
    </div>
  );
}
