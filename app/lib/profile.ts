// Contributor profile rules: streaks and achievements. Pure, so they are unit-tested.

export type Achievement = { id: string; name: string; description: string; earned: boolean; progress: number; goal: number };

const DAY = 24 * 3600 * 1000;

/**
 * Consecutive UTC days with at least one valid upload, ending today, or yesterday if today
 * has none yet (so a streak doesn't read 0 until the first upload of the day).
 */
export function streakDays(activeDays: string[], today: string): number {
  const set = new Set(activeDays);
  let cursor = Date.parse(`${today}T00:00:00Z`);
  if (!set.has(today)) cursor -= DAY;
  let count = 0;
  while (set.has(new Date(cursor).toISOString().slice(0, 10))) {
    count += 1;
    cursor -= DAY;
  }
  return count;
}

export type AchievementInput = {
  nodes: number;
  multiSensor: boolean;
  countries: number;
  validUploads: number;
  streak: number;
  bestUptime: number;
  labelled: number;
  rank: number | null;
  tierIndex: number;
};

/** Milestones computed from real activity; nothing is granted by hand. */
export function achievementsFor(input: AchievementInput): Achievement[] {
  const make = (id: string, name: string, description: string, value: number, goal: number): Achievement => ({
    id,
    name,
    description,
    earned: value >= goal,
    progress: Math.min(value, goal),
    goal,
  });
  return [
    make("first-node", "First node", "Joined the network with an ESP32.", input.nodes, 1),
    make("first-upload", "First valid upload", "Sent a signed reading that passed every check.", input.validUploads, 1),
    make("uploads-1k", "1,000 valid uploads", "About three hours of clean data.", input.validUploads, 1_000),
    make("uploads-100k", "100,000 valid uploads", "A long-running, reliable station.", input.validUploads, 100_000),
    make("streak-7", "7-day streak", "Valid data every day for a week.", input.streak, 7),
    make("streak-30", "30-day streak", "Valid data every day for a month.", input.streak, 30),
    make("uptime-95", "Always on", "A node online for 95% of the last 24 hours.", Math.round(input.bestUptime * 100), 95),
    make("first-label", "Smell teacher", "Named a smell event, training the open model.", input.labelled, 1),
    make("labels-25", "Model trainer", "Named 25 smell events.", input.labelled, 25),
    make("multi-sensor", "Two noses", "A node with two different gas sensors.", input.multiSensor ? 1 : 0, 1),
    make("fleet-3", "Small fleet", "Three or more nodes.", input.nodes, 3),
    make("tracker", "Tracker tier", "Earned 100 tROINT.", input.tierIndex, 2),
    make("top-10", "Top 10", "Ranked in the network's top ten contributors.", input.rank !== null && input.rank <= 10 ? 1 : 0, 1),
  ];
}
