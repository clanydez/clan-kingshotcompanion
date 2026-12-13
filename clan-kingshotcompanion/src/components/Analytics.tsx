import { useEffect, useState } from "react";
import { Upload, Lock, Loader2, BarChart3, ChevronDown } from "lucide-react";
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

function formatBig(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  return n.toLocaleString();
}

type Member = { player: string; damage: number; ralliesLed: number; ralliesJoined: number };
type Violation = { player: string; rule: string; status: string; rally: number };
type Cascade = { player: string; skippedLeader: string; joinedLeader: string };

type Hunt = {
  hunt: string;
  trap: number;
  totalDamage: number;
  fought: number;
  validRallies: number;
  violations: Violation[];
  cascades: Cascade[];
  members: Member[];
};

export function Analytics() {
  const [hunts, setHunts] = useState<Hunt[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordOk, setPasswordOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"recent" | "last5" | "last10">("recent");
  const [trapFilter, setTrapFilter] = useState<"all" | "1" | "2">("all");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.storage.from(BUCKET).download(FILE_PATH);
    if (error) {
      setError(texts["analytics.noData"] || "No data yet.");
      setHunts([]);
      setLoading(false);
      return;
    }
    try {
      const text = await data.text();
      const json = JSON.parse(text);
      const parsed: Hunt[] = (json.hunts || []).map((h: Record<string, unknown>) => {
        const rallies = Array.isArray(h.rallies) ? h.rallies : [];
        const valid = rallies.filter((r: Record<string, unknown>) => {
          const dmg = String(r.damage || "").trim();
          const ms = Number(r.marchSeconds) || 0;
          return dmg && dmg !== "0" && ms !== 300;
        });
        return {
          hunt: String(h.hunt || ""),
          trap: Number(h.trap) || 0,
          totalDamage: Number(h.totalDamage) || 0,
          fought: Number(h.fought) || 0,
          validRallies: valid.length,
          violations: Array.isArray(h.violations)
            ? h.violations.map((v: Record<string, unknown>) => ({
                player: String(v.player || ""),
                rule: String(v.rule || ""),
                status: String(v.status || ""),
                rally: Number(v.rally) || 0,
              }))
            : [],
          cascades: Array.isArray(h.cascade)
            ? h.cascade.map((c: Record<string, unknown>) => ({
                player: String(c.player || ""),
                skippedLeader: String(c.skippedLeader || ""),
                joinedLeader: String(c.joinedLeader || ""),
              }))
            : [],
          members: Array.isArray(h.members)
            ? h.members.map((m: Record<string, unknown>) => ({
                player: String(m.player || ""),
                damage: Number(m.damage) || 0,
                ralliesLed: Number(m.ralliesLed) || 0,
                ralliesJoined: Number(m.ralliesJoined) || 0,
              }))
            : [],
        };
      });
      setHunts(parsed);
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
    if (error) setError("Upload failed: " + error.message);
    else await loadData();
    setUploading(false);
    setPasswordOk(false);
  }

  const huntDates = [...new Set(hunts.map((h) => h.hunt.slice(0, 10)).filter(Boolean))].sort().reverse();
  const dateLimit = filter === "recent" ? 1 : filter === "last5" ? 5 : 10;
  const allowedDates = new Set(huntDates.slice(0, dateLimit));

  const filtered = hunts.filter((h) => {
    const date = h.hunt.slice(0, 10);
    const matchesHunt = allowedDates.has(date);
    const matchesTrap = trapFilter === "all" || String(h.trap) === trapFilter;
    return matchesHunt && matchesTrap;
  });

  const totalDamage = filtered.reduce((s, h) => s + h.totalDamage, 0);
  const totalRallies = filtered.reduce((s, h) => s + h.validRallies, 0);
  const totalViolations = filtered.reduce((s, h) => s + h.violations.length, 0);
  const totalCascades = filtered.reduce((s, h) => s + h.cascades.length, 0);
  const avgParticipants = filtered.length
    ? Math.round(filtered.reduce((s, h) => s + h.fought, 0) / filtered.length)
    : 0;

  // Aggregates for detail views
  const playerDamage: Record<string, number> = {};
  const playerLed: Record<string, number> = {};
  const playerJoined: Record<string, number> = {};
  const allViolations: Violation[] = [];
  const allCascades: Cascade[] = [];
  filtered.forEach((h) => {
    h.members.forEach((m) => {
      if (m.player) {
        playerDamage[m.player] = (playerDamage[m.player] || 0) + m.damage;
        playerLed[m.player] = (playerLed[m.player] || 0) + m.ralliesLed;
        playerJoined[m.player] = (playerJoined[m.player] || 0) + m.ralliesJoined;
      }
    });
    allViolations.push(...h.violations);
    allCascades.push(...h.cascades);
  });

  const topDamage = Object.entries(playerDamage)
    .map(([player, damage]) => ({
      player,
      damage,
      led: playerLed[player] || 0,
      joined: playerJoined[player] || 0,
    }))
    .sort((a, b) => b.damage - a.damage);

  // Violation / cascade aggregates per player
  const violByPlayer: Record<string, { skipped: number; wrongHero: number; overCap: number }> = {};
  allViolations.forEach((v) => {
    if (!violByPlayer[v.player]) violByPlayer[v.player] = { skipped: 0, wrongHero: 0, overCap: 0 };
    if (v.rule === "skipped_rally") violByPlayer[v.player].skipped++;
    else if (v.rule === "wrong_hero") violByPlayer[v.player].wrongHero++;
    else if (v.rule === "over_cap") violByPlayer[v.player].overCap++;
  });
  const cascadeByPlayer: Record<string, number> = {};
  allCascades.forEach((c) => {
    if (c.player) cascadeByPlayer[c.player] = (cascadeByPlayer[c.player] || 0) + 1;
  });
  const violList = Object.entries(violByPlayer)
    .map(([player, counts]) => ({ player, ...counts }))
    .sort((a, b) => b.skipped + b.wrongHero - (a.skipped + a.wrongHero));

  // Hunts joined per player (count of hunts where they appear in members)
  const huntsJoined: Record<string, number> = {};
  filtered.forEach((h) => {
    h.members.forEach((m) => {
      if (m.player) huntsJoined[m.player] = (huntsJoined[m.player] || 0) + 1;
    });
  });
  const participantsList = Object.entries(huntsJoined)
    .map(([player, count]) => ({ player, count }))
    .sort((a, b) => b.count - a.count);

  const skippedCount: Record<string, number> = {};
  const joinedCount: Record<string, number> = {};
  allCascades.forEach((c) => {
    if (c.skippedLeader) skippedCount[c.skippedLeader] = (skippedCount[c.skippedLeader] || 0) + 1;
    if (c.joinedLeader) joinedCount[c.joinedLeader] = (joinedCount[c.joinedLeader] || 0) + 1;
  });
  const topSkipped = Object.entries(skippedCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topJoined = Object.entries(joinedCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const trapActive = (t: "1" | "2") => trapFilter === "all" || trapFilter === t;

  function toggle(id: string) {
    setOpen(open === id ? null : id);
  }

  return (
    <div className="space-y-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {texts["analytics.title"] || "Bear Hunt Analytics"}
          </h1>
          <p className="mt-1 text-muted">{texts["analytics.subtitle"] || ""}</p>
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
            {texts["analytics.selectFile"] || "Select Hunt JSON file"}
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

      {hunts.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["recent", "last5", "last10"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                  filter === f ? "bg-primary text-primary-fg" : "border border-border bg-surface hover:bg-surface-2"
                }`}
              >
                {f === "recent"
                  ? texts["analytics.recentHunt"] || "Recent Hunt"
                  : f === "last5"
                  ? texts["analytics.last5"] || "Last 5 Hunts"
                  : texts["analytics.last10"] || "Last 10 Hunts"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTrapFilter("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                trapFilter === "all" ? "bg-primary/20 text-primary border border-primary/40" : "border border-border bg-surface"
              }`}
            >
              {texts["analytics.bothTraps"] || "Both"}
            </button>
            {(["1", "2"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrapFilter(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  trapActive(t) ? "bg-primary/20 text-primary border border-primary/40" : "border border-border bg-surface"
                }`}
              >
                {texts["analytics.trap"] || "Trap"} {t}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            {texts["analytics.showing"] || "Showing:"} {[...allowedDates].sort().reverse().map(formatShortDate).join(", ")}
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-muted">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading…
        </div>
      ) : hunts.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">{texts["analytics.noData"] || "No data yet."}</p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
            <h2 className="font-semibold">Alliance Total</h2>

            <Expandable
              label="Damage & Rallies"
              value={`${formatBig(totalDamage)} · ${totalRallies} rallies`}
              open={open === "dmg"}
              onToggle={() => toggle("dmg")}
            >
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted border-b border-border">
                      <th className="pb-2 font-medium">Name</th>
                      <th className="pb-2 font-medium text-right">Damage</th>
                      <th className="pb-2 font-medium text-right">Lead</th>
                      <th className="pb-2 font-medium text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDamage.map((u) => (
                      <tr key={u.player} className="border-b border-border/50">
                        <td className="py-1.5">{u.player}</td>
                        <td className="py-1.5 text-right tabular-nums">{formatBig(u.damage)}</td>
                        <td className="py-1.5 text-right tabular-nums">{u.led}</td>
                        <td className="py-1.5 text-right tabular-nums">{u.joined}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Expandable>

            <Expandable
              label="Violations & Cascades"
              value={`${totalViolations} · ${totalCascades}`}
              open={open === "viol"}
              onToggle={() => toggle("viol")}
            >
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted border-b border-border">
                      <th className="pb-2 font-medium">Name</th>
                      <th className="pb-2 font-medium text-right">Rally Skipped</th>
                      <th className="pb-2 font-medium text-right">Wrong Hero</th>
                    </tr>
                  </thead>
                  <tbody>
                    {violList.map((v) => (
                      <tr key={v.player} className="border-b border-border/50">
                        <td className="py-1.5">{v.player}</td>
                        <td className="py-1.5 text-right tabular-nums">{v.skipped}</td>
                        <td className="py-1.5 text-right tabular-nums">{v.wrongHero}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Expandable>

            <Expandable
              label="Average participants"
              value={avgParticipants.toString()}
              open={open === "part"}
              onToggle={() => toggle("part")}
            >
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted border-b border-border">
                      <th className="pb-2 font-medium">Name</th>
                      <th className="pb-2 font-medium text-right">Hunts Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participantsList.map((p) => (
                      <tr key={p.player} className="border-b border-border/50">
                        <td className="py-1.5">{p.player}</td>
                        <td className="py-1.5 text-right tabular-nums">{p.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Expandable>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="font-semibold mb-4">{texts["analytics.rallyLeaders"] || "Rally Leaders"}</h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-medium text-muted mb-3">{texts["analytics.mostSkipped"] || "Most Skipped"}</h3>
                <ol className="space-y-2">
                  {topSkipped.map(([name, count], i) => (
                    <li key={name} className="flex items-center justify-between text-sm">
                      <span>{i + 1}. {name}</span>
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
                      <span>{i + 1}. {name}</span>
                      <span className="font-medium tabular-nums">{count}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Expandable({
  label,
  value,
  open,
  onToggle,
  children,
}: {
  label: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-surface-2/60 p-3">
      <button onClick={onToggle} className="flex w-full items-center justify-between text-left">
        <div>
          <p className="text-xs text-muted">{label}</p>
          <p className="text-lg font-semibold tabular-nums">{value}</p>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && children}
    </div>
  );
}
