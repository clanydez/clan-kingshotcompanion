import { useEffect, useState } from "react";
import { Upload, Lock, Loader2, BarChart3, Users, Swords, Trophy } from "lucide-react";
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

type HuntRow = {
  id?: number;
  hunt_start: string;
  trap: number;
  rally_num: number;
  captain: string;
  player: string;
  player_id: string;
  role: string;
  troops: number;
  infantry: number;
  cavalry: number;
  archers: number;
  damage: number;
  rally_damage: number;
};

export function Analytics() {
  const [rows, setRows] = useState<HuntRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordOk, setPasswordOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const { data, error } = await supabase
      .from("bear_hunts")
      .select("*")
      .order("id", { ascending: false })
      .limit(5000);

    if (error) {
      setError("Could not load data. Make sure the Supabase table is set up.");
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

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const idx = (name: string) => headers.findIndex((h) => h.includes(name));

    const parsed: Omit<HuntRow, "id">[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      const get = (name: string) => cols[idx(name)]?.trim() || "";
      const num = (name: string) => parseInt(get(name).replace(/,/g, ""), 10) || 0;

      parsed.push({
        hunt_start: get("hunt start"),
        trap: num("trap"),
        rally_num: num("rally"),
        captain: get("captain"),
        player: get("player"),
        player_id: get("player id"),
        role: get("role"),
        troops: num("troops"),
        infantry: num("infantry"),
        cavalry: num("cavalry"),
        archers: num("archers"),
        damage: num("damage"),
        rally_damage: num("rally damage"),
      });
    }

    // Try to clear previous data. Ignore the error if the table is empty or policy blocks it on first upload.
    const { error: delError } = await supabase.from("bear_hunts").delete().neq("id", 0);
    if (delError && !delError.message.toLowerCase().includes("0 rows")) {
      // Only stop if it's a real permission error and we expected data
      console.warn("Delete warning:", delError.message);
    }

    const { error } = await supabase.from("bear_hunts").insert(parsed);

    if (error) {
      setError("Upload failed: " + error.message);
    } else {
      await loadData();
    }
    setUploading(false);
    setPasswordOk(false);
  }

  // Simple stats
  const totalDamage = rows.reduce((s, r) => s + (r.damage || 0), 0);
  const uniquePlayers = new Set(rows.map((r) => r.player).filter(Boolean)).size;
  const rallies = new Set(rows.map((r) => `${r.trap}-${r.rally_num}`)).size;
  const captains = rows.filter((r) => r.role?.toLowerCase() === "captain");

  const playerDamage: Record<string, number> = {};
  rows.forEach((r) => {
    if (r.player && r.damage) {
      playerDamage[r.player] = (playerDamage[r.player] || 0) + r.damage;
    }
  });
  const topPlayers = Object.entries(playerDamage)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  return (
    <div className="space-y-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Bear Hunt Analytics</h1>
          <p className="mt-1 text-muted">Shared stats from the latest uploaded hunt data.</p>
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
          <label className="block text-sm font-medium mb-2">Select CSV file</label>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={uploading}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            className="text-sm"
          />
          {uploading && <p className="mt-2 text-sm text-muted flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</p>}
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-2 text-muted"><Loader2 className="h-5 w-5 animate-spin" /> Loading stats…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">No hunt data yet. Upload a CSV to generate stats.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={Swords} label="Total Damage" value={totalDamage.toLocaleString()} />
            <Stat icon={Users} label="Players" value={uniquePlayers.toString()} />
            <Stat icon={Trophy} label="Rallies" value={rallies.toString()} />
            <Stat icon={Users} label="Captains" value={captains.length.toString()} />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="font-semibold mb-3">Top Damage Dealers</h2>
            <ol className="space-y-2">
              {topPlayers.map(([name, dmg], i) => (
                <li key={name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="text-muted w-5">{i + 1}.</span>
                    <span>{name}</span>
                  </span>
                  <span className="font-medium tabular-nums">{dmg.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-center text-xs text-muted">
            Showing {rows.length} rows from the latest upload
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Swords; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <Icon className="h-4 w-4 text-primary mb-1" />
      <p className="text-xs text-muted">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
