import { useEffect, useState } from "react";
import { Upload, Lock, Loader2, BarChart3, Users, SkipForward, ArrowRightLeft } from "lucide-react";
import { supabase } from "../lib/supabase";
import creatorFile from "../../creator.txt?raw";

function readCreator(raw: string) {
  const values: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    values[trimmed.slice(0, eq).trim().toLowerCase()] = trimmed.slice(eq + 1).trim();
  }
  return values;
}

const creator = readCreator(creatorFile);
const UPLOAD_PASSWORD = creator.uploadpassword || creator.uploadPassword || "alohomora";

type CascadeRow = {
  id?: number;
  hunt_start: string;
  trap: number;
  seen_utc: string;
  player: string;
  player_id: string;
  skipped_rally_num: number;
  skipped_captain: string;
  skipped_captain_player_id: string;
  skipped_rally_time_left_s: number;
  joined_rally_num: number;
  joined_captain: string;
  joined_captain_player_id: string;
  joined_rally_time_left_s: number;
  march_s: number;
  troops_of_room: number;
  slots_free: number;
  filled_anyway: string;
  counted: string;
};

export function Analytics() {
  const [rows, setRows] = useState<CascadeRow[]>([]);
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
    const { data, error } = await supabase
      .from("bear_cascades")
      .select("*")
      .order("id", { ascending: false })
      .limit(5000);

    if (error) {
      setError("Could not load data. Make sure the bear_cascades table exists in Supabase.");
    } else {
      setRows(data || []);
      setError(null);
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

    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      setError("File looks empty");
      setUploading(false);
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/^\ufeff/, ""));
    const idx = (name: string) => headers.findIndex((h) => h.includes(name));

    const parsed: Omit<CascadeRow, "id">[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      const get = (name: string) => (cols[idx(name)] || "").trim();
      const num = (name: string) => parseInt(get(name).replace(/,/g, ""), 10) || 0;

      parsed.push({
        hunt_start: get("hunt start"),
        trap: num("trap"),
        seen_utc: get("seen"),
        player: get("player"),
        player_id: get("player id"),
        skipped_rally_num: num("skipped rally #"),
        skipped_captain: get("skipped captain"),
        skipped_captain_player_id: get("skipped captain player id"),
        skipped_rally_time_left_s: num("skipped rally time left"),
        joined_rally_num: num("joined rally #"),
        joined_captain: get("joined captain"),
        joined_captain_player_id: get("joined captain player id"),
        joined_rally_time_left_s: num("joined rally time left"),
        march_s: num("march"),
        troops_of_room: num("troops of room"),
        slots_free: num("slots free"),
        filled_anyway: get("filled anyway"),
        counted: get("counted"),
      });
    }

    // Clear previous cascade data
    await supabase.from("bear_cascades").delete().neq("id", 0);

    const { error } = await supabase.from("bear_cascades").insert(parsed);

    if (error) {
      setError("Upload failed: " + error.message);
    } else {
      await loadData();
    }
    setUploading(false);
    setPasswordOk(false);
  }

  // Filter rows based on selection
  const huntDates = [...new Set(rows.map((r) => r.hunt_start?.slice(0, 10)).filter(Boolean))].sort().reverse();
  const recentDate = huntDates[0];
  const last5Dates = new Set(huntDates.slice(0, 5));

  const filteredRows = rows.filter((r) => {
    const date = r.hunt_start?.slice(0, 10);
    const matchesHunt = filter === "recent" ? date === recentDate : last5Dates.has(date);
    const matchesTrap = trapFilter === "all" || String(r.trap) === trapFilter;
    return matchesHunt && matchesTrap;
  });

  // Stats (based on filtered rows)
  const totalCascades = filteredRows.length;
  const uniquePlayers = new Set(filteredRows.map((r) => r.player).filter(Boolean)).size;
  const uniqueHunts = new Set(filteredRows.map((r) => r.hunt_start?.slice(0, 10)).filter(Boolean)).size;
  const filledAnyway = filteredRows.filter((r) => r.filled_anyway?.toLowerCase() === "yes").length;

  // Most skipped captains
  const skippedCount: Record<string, number> = {};
  filteredRows.forEach((r) => {
    if (r.skipped_captain) {
      skippedCount[r.skipped_captain] = (skippedCount[r.skipped_captain] || 0) + 1;
    }
  });
  const topSkipped = Object.entries(skippedCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Most joined captains
  const joinedCount: Record<string, number> = {};
  filteredRows.forEach((r) => {
    if (r.joined_captain) {
      joinedCount[r.joined_captain] = (joinedCount[r.joined_captain] || 0) + 1;
    }
  });
  const topJoined = Object.entries(joinedCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Average time left when skipped / joined
  const avgSkippedTime = filteredRows.length
    ? Math.round(filteredRows.reduce((s, r) => s + (r.skipped_rally_time_left_s || 0), 0) / filteredRows.length)
    : 0;
  const avgJoinedTime = filteredRows.length
    ? Math.round(filteredRows.reduce((s, r) => s + (r.joined_rally_time_left_s || 0), 0) / filteredRows.length)
    : 0;

  return (
    <div className="space-y-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Bear Hunt Analytics</h1>
          <p className="mt-1 text-muted">Cascade stats — players who skipped one rally and joined another.</p>
        </div>
        <button
          onClick={() => setShowPassword(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm hover:bg-surface-2"
        >
          <Upload className="h-4 w-4" />
          Upload
        </button>
      </header>

      {showPassword && (
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lock className="h-4 w-4" />
            Enter password to upload
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && checkPassword()}
              placeholder="Password"
              className="flex-1 rounded-xl border border-border bg-bg px-3 py-2 text-sm"
            />
            <button onClick={checkPassword} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-fg">
              Unlock
            </button>
          </div>
        </div>
      )}

      {passwordOk && (
        <div className="rounded-2xl border border-primary/30 bg-surface p-4">
          <label className="block text-sm font-medium mb-2">Select cascade CSV file</label>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={uploading}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            className="text-sm"
          />
          {uploading && (
            <p className="mt-2 text-sm text-muted flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Uploading…
            </p>
          )}
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter("recent")}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                filter === "recent" ? "bg-primary text-primary-fg" : "border border-border bg-surface hover:bg-surface-2"
              }`}
            >
              Recent Hunt
            </button>
            <button
              onClick={() => setFilter("last5")}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                filter === "last5" ? "bg-primary text-primary-fg" : "border border-border bg-surface hover:bg-surface-2"
              }`}
            >
              Last 5 Hunts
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
                {t === "all" ? "Both Traps" : `Trap ${t}`}
              </button>
            ))}
          </div>
          {recentDate && (
            <p className="text-xs text-muted">
              {filter === "recent"
                ? `Showing: ${recentDate}`
                : `Showing last 5 hunts (${[...last5Dates].sort().reverse().join(", ")})`}
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-muted">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading stats…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">No cascade data yet. Upload a CSV to generate stats.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={ArrowRightLeft} label="Cascades" value={totalCascades.toLocaleString()} />
            <Stat icon={Users} label="Players" value={uniquePlayers.toString()} />
            <Stat icon={BarChart3} label="Hunts" value={uniqueHunts.toString()} />
            <Stat icon={SkipForward} label="Filled Anyway" value={filledAnyway.toString()} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <h2 className="font-semibold mb-1">Avg time left when skipped</h2>
              <p className="text-2xl font-semibold tabular-nums">{avgSkippedTime}s</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <h2 className="font-semibold mb-1">Avg time left when joined</h2>
              <p className="text-2xl font-semibold tabular-nums">{avgJoinedTime}s</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <h2 className="font-semibold mb-3">Most Skipped Captains</h2>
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

            <div className="rounded-2xl border border-border bg-surface p-4">
              <h2 className="font-semibold mb-3">Most Joined Captains</h2>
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

          <p className="text-center text-xs text-muted">
            Showing {filteredRows.length} cascade events
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <Icon className="h-4 w-4 text-primary mb-1" />
      <p className="text-xs text-muted">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
