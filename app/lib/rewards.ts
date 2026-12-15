// Off-chain reward accounting. Balances accrue to the node owner's wallet; claiming
// on-chain is a later feature, so these are tracked test rewards (tROINT).

/** Reward for one valid upload, in micro-tROINT (1 tROINT = 1,000,000 units) to keep integer math. */
export const REWARD_PER_VALID_UPLOAD = 10_000; // 0.01 tROINT
/** Per node per UTC day, so one node can't dominate by uploading faster. */
export const DAILY_CAP_PER_NODE = 50_000_000; // 50 tROINT
export const UNITS_PER_TOKEN = 1_000_000;

export function rewardFor(
  validUpload: boolean,
  earnedTodayUnits: number,
  rules: { perUpload: number; dailyCap: number } = { perUpload: REWARD_PER_VALID_UPLOAD, dailyCap: DAILY_CAP_PER_NODE },
): number {
  if (!validUpload) return 0;
  return Math.max(0, Math.min(rules.perUpload, rules.dailyCap - earnedTodayUnits));
}

export function formatReward(units: number): string {
  const value = units / UNITS_PER_TOKEN;
  return value >= 100 ? value.toFixed(0) : value >= 1 ? value.toFixed(2) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

export const TIERS = [
  { name: "Sniffer", min: 0 },
  { name: "Scout", min: 10 },
  { name: "Tracker", min: 100 },
  { name: "Nose", min: 1_000 },
  { name: "Master Nose", min: 10_000 },
] as const;

export type TierName = (typeof TIERS)[number]["name"];

/** Tier from a balance in tROINT units, plus progress toward the next tier (0–1). */
export function tierFor(units: number): { name: TierName; next: TierName | null; progress: number } {
  const tokens = units / UNITS_PER_TOKEN;
  let index = 0;
  for (let i = 0; i < TIERS.length; i += 1) if (tokens >= TIERS[i]!.min) index = i;
  const current = TIERS[index]!;
  const next = TIERS[index + 1];
  return {
    name: current.name,
    next: next?.name ?? null,
    progress: next ? Math.min(1, (tokens - current.min) / (next.min - current.min)) : 1,
  };
}

export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
