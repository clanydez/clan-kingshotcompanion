import { useEffect, useState, type ReactNode } from "react";
import { Crosshair, RotateCcw, Shield, Swords } from "lucide-react";
import {
  CAP_SHORTCUTS,
  DEFAULT,
  EMPTY,
  TROOP_KEYS,
  type Counts,
  type PlanInput,
  type TroopKey,
  computePlan,
  formatNum,
  formatPct,
  sanitizePlan,
  share,
} from "../lib/plan";
import { COPY, LANGS, detectLang, fill, langMeta, saveLang, type Copy, type Lang } from "../lib/i18n";
import creatorFile from "../../creator.txt?raw";

const STORAGE_KEY = "ks-bear-formation-v2";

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

const TROOP_ICON = {
  infantry: Shield,
  cavalry: Swords,
  archer: Crosshair,
} as const;

const TROOP_TEXT = {
  infantry: "text-infantry",
  cavalry: "text-cavalry",
  archer: "text-archer",
} as const;

const TROOP_BAR = {
  infantry: "bg-infantry",
  cavalry: "bg-cavalry",
  archer: "bg-archer",
} as const;

function loadPlan(): PlanInput | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return sanitizePlan(JSON.parse(raw) as Partial<PlanInput>);
  } catch {
    return null;
  }
}

export function Ledger() {
  const [plan, setPlan] = useState<PlanInput>(DEFAULT);
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const t = COPY[lang];

  useEffect(() => {
    const saved = loadPlan();
    if (saved) setPlan(saved);
    setLang(detectLang());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  }, [plan, ready]);

  useEffect(() => {
    const meta = langMeta(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    document.title = t.title;
  }, [lang, t.title]);

  function chooseLang(next: Lang) {
    setLang(next);
    saveLang(next);
  }

  const math = computePlan(plan);

  function patch(partial: Partial<PlanInput>) {
    setPlan((current) => ({ ...current, ...partial }));
  }

  function setOwned(key: TroopKey, value: number) {
    patch({ owned: { ...plan.owned, [key]: value } });
  }

  function setRallyCount(key: TroopKey, value: number) {
    patch({ rally: { ...plan.rally, [key]: value } });
  }

  const readyToEstimate = plan.marches > 0 && plan.marchCap > 0;

  return (
    <div>
      <header>
        <p className="text-xs font-medium tracking-widest text-primary uppercase">Kingshot</p>
        <h1 className="mt-2 font-display text-4xl text-fg sm:text-5xl">{t.title}</h1>
        <p className="mt-3 max-w-lg text-muted">{t.intro}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm text-fg">
            <span className="text-muted">{t.language}</span>
            <select
              aria-label={t.language}
              className="bg-transparent text-fg outline-none"
              value={lang}
              onChange={(event) => chooseLang(event.target.value as Lang)}
            >
              {LANGS.map((item) => (
                <option key={item.code} value={item.code} className="bg-surface text-fg">
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setPlan(DEFAULT)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm text-fg"
          >
            <RotateCcw className="size-4" aria-hidden />
            {t.reset}
          </button>
        </div>
      </header>

      <Section kicker="01" title={t.yourTroops} accent="rose">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted">{t.composition}</p>
          <p className="font-display text-2xl tabular-nums text-fg">{formatNum(math.ownedTotal)}</p>
        </div>
        <Composition counts={plan.owned} total={math.ownedTotal} />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TROOP_KEYS.map((key) => (
            <TroopField
              key={key}
              troop={key}
              label={t[key]}
              name={t[key]}
              value={plan.owned[key]}
              onChange={(value) => setOwned(key, value)}
              hint={math.ownedTotal > 0 ? formatPct(share(plan.owned[key], math.ownedTotal)) : "—"}
              placeholder={key === "infantry" ? t.ownedInf : key === "cavalry" ? t.ownedCav : t.ownedArch}
            />
          ))}
        </div>
      </Section>

      <Section kicker="02" title={t.yourRally} accent="wine">
        <p className="text-sm text-muted">{t.rallyNote}</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TROOP_KEYS.map((key) => (
            <TroopField
              key={key}
              troop={key}
              label={t[key]}
              name={t[key]}
              value={plan.rally[key]}
              onChange={(value) => setRallyCount(key, value)}
              hint={math.rallyTotal > 0 ? formatPct(share(plan.rally[key], math.rallyTotal)) : "—"}
              placeholder={key === "infantry" ? t.rallyInf : key === "cavalry" ? t.rallyCav : t.rallyArch}
            />
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          {t.rallyTotal} <span className="tabular-nums text-fg">{formatNum(math.rallyTotal)}</span>
        </p>
      </Section>

      <Section kicker="03" title={t.marches} accent="copper">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-muted">{t.troopsPerMarch}</span>
            <CountInput value={plan.marchCap} onChange={(marchCap) => patch({ marchCap })} label={t.troopsPerMarch} />
          </label>
          <div>
            <span className="mb-2 block text-sm text-muted">{t.numberOfMarches}</span>
            <div className="flex h-12 items-center rounded-xl border border-border bg-surface">
              <button
                type="button"
                className="h-12 w-12 text-xl text-fg"
                aria-label={t.fewerMarches}
                onClick={() => patch({ marches: Math.max(0, plan.marches - 1) })}
              >
                −
              </button>
              <input
                inputMode="numeric"
                aria-label={t.numberOfMarches}
                className="h-12 w-full bg-transparent text-center text-xl tabular-nums text-fg outline-none"
                value={String(plan.marches)}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
                  patch({ marches: Math.min(30, digits === "" ? 0 : Number(digits)) });
                }}
              />
              <button
                type="button"
                className="h-12 w-12 text-xl text-fg"
                aria-label={t.moreMarches}
                onClick={() => patch({ marches: Math.min(30, plan.marches + 1) })}
              >
                +
              </button>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {CAP_SHORTCUTS.map((cap) => (
            <button key={cap} type="button" onClick={() => patch({ marchCap: cap })} className={chip(plan.marchCap === cap)}>
              {formatNum(cap)}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">{t.minNote}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <TroopField
            troop="infantry"
            label={t.infantry}
            name={t.infantry}
            value={plan.minimum.infantry}
            onChange={(infantry) => patch({ minimum: { ...plan.minimum, infantry } })}
            hint={t.atLeast}
          />
          <TroopField
            troop="cavalry"
            label={t.cavalry}
            name={t.cavalry}
            value={plan.minimum.cavalry}
            onChange={(cavalry) => patch({ minimum: { ...plan.minimum, cavalry } })}
            hint={t.atLeast}
          />
        </div>
        <p className="mt-3 text-sm text-muted">{t.minKeep}</p>
        {readyToEstimate &&
        (math.each.infantry < plan.minimum.infantry || math.each.cavalry < plan.minimum.cavalry) ? (
          <p className="mt-2 text-sm text-danger">{t.minShort}</p>
        ) : null}
      </Section>

      <Section kicker="04" title={t.formation} accent="crimson">
        <FormationLine
          title={t.perMarch}
          note={plan.marches === 1 ? t.oneMarch : fill(t.nMarches, plan.marches)}
          counts={readyToEstimate ? math.each : EMPTY}
          labels={t}
        />
        <FormationLine title={t.yourRally} counts={plan.rally} labels={t} />
        <FormationLine title={t.leftHome} counts={math.left} signed labels={t} />
      </Section>

      {creator.name || creator.server || creator.alliance ? (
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
      ) : null}
    </div>
  );
}

function chip(active: boolean): string {
  return active
    ? "h-11 rounded-xl bg-primary px-3 text-sm font-medium text-primary-fg"
    : "h-11 rounded-xl border border-border bg-surface px-3 text-sm text-fg";
}

function Section({
  kicker,
  title,
  accent,
  children,
}: {
  kicker: string;
  title: string;
  accent: "rose" | "wine" | "copper" | "crimson";
  children: ReactNode;
}) {
  const styles = {
    rose: { bar: "bg-rose-400", kicker: "text-rose-300", card: "bg-rose-950/40 border-rose-900/60" },
    wine: { bar: "bg-fuchsia-500", kicker: "text-fuchsia-300", card: "bg-fuchsia-950/35 border-fuchsia-900/55" },
    copper: { bar: "bg-orange-400", kicker: "text-orange-300", card: "bg-orange-950/35 border-orange-900/55" },
    crimson: { bar: "bg-red-500", kicker: "text-red-300", card: "bg-red-950/40 border-red-900/60" },
  }[accent];

  return (
    <section className={`mt-8 overflow-hidden rounded-2xl border ${styles.card}`}>
      <div className={`h-1.5 ${styles.bar}`} />
      <div className="px-4 py-4 sm:px-5">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl text-fg">{title}</h2>
          <span className={`text-xs tracking-widest ${styles.kicker}`}>{kicker}</span>
        </div>
        {children}
      </div>
    </section>
  );
}

function Composition({ counts, total }: { counts: Counts; total: number }) {
  return (
    <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-track" aria-hidden>
      {TROOP_KEYS.map((key) => (
        <div
          key={key}
          className={TROOP_BAR[key]}
          style={{ width: total > 0 ? `${(counts[key] / total) * 100}%` : "0%" }}
        />
      ))}
    </div>
  );
}

function FormationLine({
  title,
  note,
  counts,
  signed = false,
  labels,
}: {
  title: string;
  note?: string;
  counts: Counts;
  signed?: boolean;
  labels: Copy;
}) {
  const names = { infantry: labels.infantry, cavalry: labels.cavalry, archer: labels.archer };
  return (
    <div className="border-b border-border py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-fg">{title}</p>
        {note ? <p className="text-xs text-muted">{note}</p> : null}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {TROOP_KEYS.map((key) => (
          <div key={key}>
            <p className={`text-xs ${TROOP_TEXT[key]}`}>{names[key]}</p>
            <p className={`mt-1 text-lg tabular-nums ${signed && counts[key] < 0 ? "text-danger" : "text-fg"}`}>
              {formatNum(counts[key])}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TroopField({
  troop,
  label,
  name,
  value,
  onChange,
  hint,
  placeholder,
}: {
  troop: TroopKey;
  label: string;
  name: string;
  value: number;
  onChange: (value: number) => void;
  hint: string;
  placeholder?: string;
}) {
  const Icon = TROOP_ICON[troop];
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className={`inline-flex items-center gap-1.5 ${TROOP_TEXT[troop]}`}>
          <Icon className="size-4" aria-hidden />
          {label}
        </span>
        <span className="tabular-nums text-muted">{hint}</span>
      </span>
      <CountInput value={value} onChange={onChange} label={name} placeholder={placeholder} />
    </label>
  );
}

function CountInput({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const shown = focused ? draft : placeholder && value === 0 ? "" : formatNum(value);

  return (
    <input
      inputMode="numeric"
      aria-label={label}
      placeholder={placeholder}
      className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-base tabular-nums text-fg outline-none placeholder:text-muted/70"
      value={shown}
      onFocus={() => {
        setFocused(true);
        setDraft(value ? String(value) : "");
      }}
      onBlur={() => setFocused(false)}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 9);
        setDraft(digits);
        onChange(digits === "" ? 0 : Number(digits));
      }}
    />
  );
}
