import { useEffect, useState } from "react";
import { Calendar, Castle, Crown, PawPrint, Sparkles, Users, MapPin, Loader2, AlertCircle, Swords } from "lucide-react";

type Milestone = {
  day: number;
  name: string;
  category: string;
  icon: typeof Crown;
  fixed: boolean;
};

const MILESTONES: Milestone[] = [
  { day: 0, name: "Gen 1 Heroes", category: "heroes", icon: Crown, fixed: true },
  { day: 4, name: "Sanctuary Battle Sign-ups", category: "battles", icon: Castle, fixed: true },
  { day: 7, name: "First Sanctuary Battle", category: "battles", icon: Castle, fixed: true },
  { day: 14, name: "Plains Fog Clears", category: "map", icon: MapPin, fixed: true },
  { day: 38, name: "Fertile Land Fog Clears", category: "map", icon: MapPin, fixed: true },
  { day: 45, name: "Alliance Resource Exchange", category: "features", icon: Users, fixed: true },
  { day: 47, name: "Gen 2 Heroes", category: "heroes", icon: Crown, fixed: false },
  { day: 54, name: "First Castle Battle", category: "battles", icon: Castle, fixed: true },
  { day: 55, name: "Gen 1 Pets", category: "pets", icon: PawPrint, fixed: false },
  { day: 70, name: "Age of Truegold (TG 1–3)", category: "truegold", icon: Sparkles, fixed: true },
  { day: 72, name: "Gen 2 Pets", category: "pets", icon: PawPrint, fixed: false },
  { day: 110, name: "Gen 3 Heroes + Masters", category: "heroes", icon: Crown, fixed: false },
  { day: 152, name: "Truegold 5 + Crucible", category: "truegold", icon: Sparkles, fixed: false },
  { day: 197, name: "Gen 4 Heroes", category: "heroes", icon: Crown, fixed: false },
  { day: 222, name: "War Academy / T11", category: "features", icon: Users, fixed: false },
];

type KingdomData = {
  kingdomId: number;
  openTime: string;
};

type CalendarEvent = {
  title: string;
  type: string;
  isActive: boolean;
  startUtc: string;
  endUtc: string;
  isMainEvent?: boolean;
};

async function fetchKingdom(kingdomId: string): Promise<KingdomData | null> {
  const res = await fetch(`/api/kingdom?kingdomId=${encodeURIComponent(kingdomId)}`);
  if (!res.ok) throw new Error("API request failed");
  const json = await res.json();
  const servers = json?.data?.servers;
  if (!Array.isArray(servers) || servers.length === 0) return null;
  return servers[0];
}

async function fetchEvents(): Promise<CalendarEvent[]> {
  const res = await fetch("/api/events");
  if (!res.ok) throw new Error("Events API failed");
  const json = await res.json();
  return json?.calendar?.events ?? [];
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function Roadmap() {
  const [kingdom, setKingdom] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<KingdomData | null>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Load recurring events once on mount
  useEffect(() => {
    let cancelled = false;
    setEventsLoading(true);
    fetchEvents()
      .then((list) => {
        if (!cancelled) setEvents(list);
      })
      .catch(() => {
        if (!cancelled) setEventsError("Could not load events calendar.");
      })
      .finally(() => {
        if (!cancelled) setEventsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load kingdom timeline when submitted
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
  const activeEvents = events.filter((e) => e.isActive);
  const upcomingEvents = events.filter((e) => !e.isActive).slice(0, 8);

  return (
    <div className="space-y-10">
      <header>
        <div className="flex items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Kingdom Roadmap</h1>
          <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-primary">
            Work in Progress
          </span>
        </div>
        <p className="mt-1 text-muted">
          Kingdom unlock dates + current recurring events.
        </p>
      </header>

      {/* Kingdom timeline */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Kingdom Timeline</h2>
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
          <div className="flex items-center justify-center gap-2 py-6 text-muted">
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
          <div className="space-y-4">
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
                Exact = fixed for every kingdom. Approx = can shift with group releases and optimizations.
              </p>
            </div>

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
                        <span className="text-xs text-muted whitespace-nowrap">{formatDate(date)}</span>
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
        )}

        {!submitted && !loading && (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-6 text-center">
            <Calendar className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 text-sm text-muted">Enter a kingdom number above to see its unlock timeline.</p>
          </div>
        )}
      </section>

      {/* Recurring / current events */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Swords className="h-5 w-5 text-primary" />
          Recurring Events
        </h2>

        {eventsLoading && (
          <div className="flex items-center gap-2 text-muted text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading events…
          </div>
        )}

        {eventsError && (
          <p className="text-sm text-danger">{eventsError}</p>
        )}

        {!eventsLoading && activeEvents.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted">Active now</h3>
            <div className="space-y-2">
              {activeEvents.map((ev, i) => (
                <div key={i} className="rounded-xl border border-primary/30 bg-surface px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{ev.title}</span>
                    <span className="text-[10px] uppercase tracking-wide text-primary">{ev.type}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(ev.startUtc)} – {formatDate(ev.endUtc)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!eventsLoading && upcomingEvents.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium uppercase tracking-wider text-muted">Recent / upcoming</h3>
            <div className="space-y-2">
              {upcomingEvents.map((ev, i) => (
                <div key={i} className="rounded-xl border border-border bg-surface px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{ev.title}</span>
                    <span className="text-[10px] uppercase tracking-wide text-muted">{ev.type}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(ev.startUtc)} – {formatDate(ev.endUtc)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-muted pt-2">
          Events data from kingshot.net · Times are UTC
        </p>
      </section>
    </div>
  );
}
