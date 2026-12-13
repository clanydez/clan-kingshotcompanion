import { useEffect, useState } from "react";
import { Upload, Lock, Loader2, BarChart3 } from "lucide-react";
import { supabase } from "../lib/supabase";
import creatorFile from "../../creator.txt?raw";
import textsFile from "../../config/texts.ini?raw";
import { parseIni } from "../lib/config";

const creator = parseIni(creatorFile);
const texts = parseIni(textsFile);
const UPLOAD_PASSWORD = creator.uploadpassword || creator.uploadPassword || "alohomora";

const BUCKET = "hunt-data";
const FILE_PATH = "latest.json";

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00Z");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

type CascadeEvent = {
  hunt: string;
  trap: number;
  player: string;
  skippedLeader: string;
  joinedLeader: string;
  secondsLeft: number;
  filledAnyway: boolean;
};

export function Analytics() {
  const [cascades, setCascades] = useState<CascadeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordOk, setPasswordOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"recent" | "last5">("recent");
  const [trapFilter, setTrapFilter] = useState<"all" | "1" | "2">("all");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.storage.from(BUCKET).download(FILE_PATH);
    if (error) {
      setError("No data yet. Upload a JSON file to get started.");
      setCascades([]);
      setLoading(false);
      return;
    }
    try {
      const text = await data.text();
      const json = JSON.parse(text);
      const events: CascadeEvent[] = [];
      for (const hunt of json.hunts || []) {
        for (const c of hunt.cascade || []) {
          events.push({
            hunt: hunt.hunt || "",
            trap: hunt.trap || 0,
            player: c.player || "",
            skippedLeader: c.skippedLeader || "",
            joinedLeader: c.joinedLeader || "",
            secondsLeft: c.secondsLeft || 0,
            filledAnyway: !!c.filledAnyway,
          });
        }
      }
      setCascades(events);
    } catch {
      setError("Could not read the uploaded file.");
    }
    setLoading(false);
  }

  function checkPassword() {
    if (password === UPLOAD_PASSWORD) {
      setPasswordOk(true);
      setShowPassword(false);
      setPassword("");
    } else {
      setError("Wrong password");
    }
  }

  async function handleFile(file: File) {
    if (!file) return;
    setUploading(true);
    setError(null);

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(FILE_PATH, file, { upsert: true, contentType: "application/json" });

    if (error) {
      setError("Upload failed: " + error.message);
    } else {
      await loadData();
    }
    setUploading(false);
    setPasswordOk(false);
  }

  const huntDates = [...new Set(cascades.map((c) => c.hunt?.slice(0, 10)).filter(Boolean))].sort().reverse();
  const recentDate = huntDates[0];
  const last5Dates = new Set(huntDates.slice(0, 5));

  const filtered = cascades.filter((c) => {
    const date = c.hunt?.slice(0, 10);
    const matchesHunt = filter === "recent" ? date === recentDate : last5Dates.has(date);
    const matchesTrap = trapFilter === "all" || String(c.trap) === trapFilter;
    return matchesHunt && matchesTrap;
  });

  const skippedCount: Record<string, number> = {};
  const joinedCount: Record<string, number> = {};
  filtered.forEach((c) => {
    if (c.skippedLeader) skippedCount[c.skippedLeader] = (skippedCount[c.skippedLeader] || 0) + 1;
    if (c.joinedLeader) joinedCount[c.joinedLeader] = (joinedCount[c.joinedLeader] || 0) + 1;
  });
  const topSkipped = Object.entries(skippedCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topJoined = Object.entries(joinedCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="space-y-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {texts["analytics.title"] || "Bear Hunt Analytics"}
          </h1>
          <p className="mt-1 text-muted">{texts["analytics.subtitle"] || "Cascade stats"}</p>
        </div>
        <button
          onClick={() => setShowPassword(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm hover:bg-surface-2"
        >
          <Upload className="h-4 w-4" />
          {texts["analytics.upload"] || "Upload"}
        </button>
      </header>

      {showPassword && (
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lock className="h-4 w-4" />
            {texts["analytics.passwordPrompt"] || "Enter password to upload"}
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && checkPassword()}
              placeholder={texts["analytics.passwordPlaceholder"] || "Password"}
              className="flex-1 rounded-xl border border-border bg-bg px-3 py-2 text-sm"
            />
            <button onClick={checkPassword} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-fg">
              {texts["analytics.unlock"] || "Unlock"}
            </button>
          </div>
        </div>
      )}

      {passwordOk && (
        <div className="rounded-2xl border border-primary/30 bg-surface p-4">
          <label className="block text-sm font-medium mb-2">
            {texts["analytics.selectFile"] || "Select JSON file"}
          </label>
          <input
            type="file"
            accept=".json,application/json"
            disabled={uploading}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            className="text-sm"
          />
          {uploading && (
            <p className="mt-2 text-sm text-muted flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> {texts["analytics.uploading"] || "Uploading…"}
            </p>
          )}
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      {cascades.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter("recent")}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                filter === "recent" ? "bg-primary text-primary-fg" : "border border-border bg-surface hover:bg-surface-2"
              }`}
            >
              {texts["analytics.recentHunt"] || "Recent Hunt"}
            </button>
            <button
              onClick={() => setFilter("last5")}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                filter === "last5" ? "bg-primary text-primary-fg" : "border border-border bg-surface hover:bg-surface-2"
              }`}
            >
              {texts["analytics.last5"] || "Last 5 Hunts"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", "1", "2"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrapFilter(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  trapFilter === t ? "bg-primary/20 text-primary border border-primary/40" : "border border-border bg-surface hover:bg-surface-2"
                }`}
              >
                {t === "all" ? (texts["analytics.bothTraps"] || "Both Traps") : `${texts["analytics.trap"] || "Trap"} ${t}`}
              </button>
            ))}
          </div>
          {recentDate && (
            <p className="text-xs text-muted">
              {filter === "recent"
                ? `${texts["analytics.showing"] || "Showing:"} ${formatShortDate(recentDate)}`
                : `${texts["analytics.showingLast5"] || "Showing last 5 hunts"} (${[...last5Dates].sort().reverse().map(formatShortDate).join(", ")})`}
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-muted">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading stats…
        </div>
      ) : cascades.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">{texts["analytics.noData"] || "No data yet. Upload a JSON file."}</p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="font-semibold mb-4">{texts["analytics.rallyLeaders"] || "Rally Leaders"}</h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-muted mb-3">{texts["analytics.mostSkipped"] || "Most Skipped"}</h3>
                <ol className="space-y-2">
                  {topSkipped.map(([name, count], i) => (
                    <li key={name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="text-muted w-5">{i + 1}.</span>
                        <span>{name}</span>
                      </span>
                      <span className="font-medium tabular-nums">{count}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted mb-3">{texts["analytics.toJoin"] || "To Join"}</h3>
                <ol className="space-y-2">
                  {topJoined.map(([name, count], i) => (
                    <li key={name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="text-muted w-5">{i + 1}.</span>
                        <span>{name}</span>
                      </span>
                      <span className="font-medium tabular-nums">{count}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <p className="text-center text-xs text-muted">Showing {filtered.length} cascade events</p>
        </div>
      ) : null}
    </div>
  );
}
