export type TroopKey = "infantry" | "cavalry" | "archer";

export const TROOP_KEYS: TroopKey[] = ["infantry", "cavalry", "archer"];

export const FILL_ORDER: TroopKey[] = ["archer", "cavalry", "infantry"];

export const TROOP_LABEL: Record<TroopKey, string> = {
  infantry: "Infantry",
  cavalry: "Cavalry",
  archer: "Archer",
};

export type Counts = Record<TroopKey, number>;

export type PlanInput = {
  owned: Counts;
  rally: Counts;
  minimum: { infantry: number; cavalry: number };
  marchCap: number;
  marches: number;
};

export const EMPTY: Counts = { infantry: 0, cavalry: 0, archer: 0 };

export const DEFAULT: PlanInput = {
  owned: { infantry: 0, cavalry: 0, archer: 0 },
  marchCap: 65000,
  marches: 6,
  rally: { infantry: 0, cavalry: 0, archer: 0 },
  minimum: { infantry: 6000, cavalry: 6000 },
};

export const CAP_SHORTCUTS = [50000, 65000, 80000, 100000, 135000];

const MAX_TROOPS = 999_999_999;

export function clampInt(value: unknown, max = MAX_TROOPS): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.round(n)));
}

export function counts(partial: Partial<Counts> | undefined): Counts {
  return {
    infantry: clampInt(partial?.infantry),
    cavalry: clampInt(partial?.cavalry),
    archer: clampInt(partial?.archer),
  };
}

export function sanitizePlan(raw: Partial<PlanInput> | null | undefined): PlanInput {
  return {
    owned: counts(raw?.owned),
    marchCap: clampInt(raw?.marchCap),
    marches: clampInt(raw?.marches, 30),
    rally: counts(raw?.rally),
    minimum: {
      infantry: clampInt(raw?.minimum?.infantry),
      cavalry: clampInt(raw?.minimum?.cavalry),
    },
  };
}

export function sum(c: Counts): number {
  return c.infantry + c.cavalry + c.archer;
}

export function add(a: Counts, b: Counts): Counts {
  return {
    infantry: a.infantry + b.infantry,
    cavalry: a.cavalry + b.cavalry,
    archer: a.archer + b.archer,
  };
}

export function scale(c: Counts, n: number): Counts {
  return {
    infantry: c.infantry * n,
    cavalry: c.cavalry * n,
    archer: c.archer * n,
  };
}

export function sub(a: Counts, b: Counts): Counts {
  return {
    infantry: a.infantry - b.infantry,
    cavalry: a.cavalry - b.cavalry,
    archer: a.archer - b.archer,
  };
}

export function nonNegative(c: Counts): Counts {
  return {
    infantry: Math.max(0, c.infantry),
    cavalry: Math.max(0, c.cavalry),
    archer: Math.max(0, c.archer),
  };
}

export function evenMarch(
  pool: Counts,
  marches: number,
  cap: number,
  floor: { infantry: number; cavalry: number } = { infantry: 0, cavalry: 0 },
): Counts {
  const each = { ...EMPTY };
  if (marches <= 0 || cap <= 0) return each;

  const fair: Counts = {
    infantry: Math.floor(Math.max(0, pool.infantry) / marches),
    cavalry: Math.floor(Math.max(0, pool.cavalry) / marches),
    archer: Math.floor(Math.max(0, pool.archer) / marches),
  };

  let infantry = Math.min(Math.max(0, floor.infantry), fair.infantry);
  let cavalry = Math.min(Math.max(0, floor.cavalry), fair.cavalry);
  if (infantry + cavalry > cap) {
    const share = cap / (infantry + cavalry);
    infantry = Math.min(fair.infantry, Math.floor(infantry * share));
    cavalry = Math.min(fair.cavalry, cap - infantry);
  }
  each.infantry = infantry;
  each.cavalry = cavalry;

  let room = cap - infantry - cavalry;
  for (const key of FILL_ORDER) {
    if (room <= 0) break;
    const extra = Math.min(fair[key] - each[key], room);
    if (extra > 0) {
      each[key] += extra;
      room -= extra;
    }
  }
  return each;
}

export type PlanMath = {
  ownedTotal: number;
  rallyTotal: number;
  rallyShort: TroopKey[];
  pool: Counts;
  each: Counts;
  eachTotal: number;
  marchesTotal: Counts;
  marchesSum: number;
  sent: Counts;
  sentTotal: number;
  left: Counts;
  leftTotal: number;
  room: number;
};

export function computePlan(plan: PlanInput): PlanMath {
  const afterRally = sub(plan.owned, plan.rally);
  const pool = nonNegative(afterRally);
  const each = evenMarch(pool, plan.marches, plan.marchCap, plan.minimum);
  const marchesTotal = scale(each, plan.marches);
  const sent = add(marchesTotal, plan.rally);
  const left = sub(plan.owned, sent);
  const eachTotal = sum(each);
  return {
    ownedTotal: sum(plan.owned),
    rallyTotal: sum(plan.rally),
    rallyShort: TROOP_KEYS.filter((key) => afterRally[key] < 0),
    pool,
    each,
    eachTotal,
    marchesTotal,
    marchesSum: sum(marchesTotal),
    sent,
    sentTotal: sum(sent),
    left,
    leftTotal: sum(left),
    room: plan.marchCap > 0 ? Math.max(0, plan.marchCap - eachTotal) : 0,
  };
}

export function formatNum(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "−" : "";
  return sign + Math.abs(rounded).toLocaleString("en-US");
}

export function formatPct(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text}%`;
}

export function share(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

function line(label: string, c: Counts): string {
  return `${label} — Inf ${formatNum(c.infantry)} · Cav ${formatNum(c.cavalry)} · Arch ${formatNum(c.archer)} (${formatNum(sum(c))})`;
}

export function planSummary(plan: PlanInput, math: PlanMath): string {
  const ownedPct = TROOP_KEYS.map(
    (key) => `${TROOP_LABEL[key]} ${formatPct(share(plan.owned[key], math.ownedTotal))}`,
  ).join(" · ");
  return [
    "KS Bear Formation",
    `Owned ${formatNum(math.ownedTotal)} — ${ownedPct}`,
    line("Rally", plan.rally),
    `March limit ${formatNum(plan.marchCap)} × ${plan.marches}`,
    `Minimum per march — Inf ${formatNum(plan.minimum.infantry)} · Cav ${formatNum(plan.minimum.cavalry)}`,
    "Priority: archers, then cavalry, then infantry. Same count on every march.",
    line("Each march", math.each),
    line(`${plan.marches} × march`, math.marchesTotal),
    line("+ Rally", plan.rally),
    line("+ Home", math.left),
    line("= You have", plan.owned),
    verdict(plan, math),
  ].join("\n");
}

export function verdict(plan: PlanInput, math: PlanMath): string {
  if (plan.marches <= 0 || plan.marchCap <= 0) {
    return "Set the march size and how many marches.";
  }
  if (math.rallyShort.length > 0) {
    const names = math.rallyShort.map((key) => (key === "archer" ? "archers" : TROOP_LABEL[key].toLowerCase()));
    const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return `The rally asks for more ${joined} than you have. Marches only use what's left.`;
  }
  if (math.eachTotal === 0) {
    return "Nothing left to put in a march after the rally.";
  }
  if (math.room > 0) {
    return `Each march is ${formatNum(math.room)} under the ${formatNum(plan.marchCap)} limit. Not enough troops left after the rally.`;
  }
  return "Each march is full. Archers take the slots first, then cavalry, then infantry.";
}
