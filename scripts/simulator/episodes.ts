// Smell episodes the simulator plants (and the AI benchmark uses as ground truth): meals at
// local meal times, everything else at random, each with a sensor-specific gain.

import { between, rng, type Episode, type Sensor } from "./signal.ts";
import { CITIES, EPISODES } from "./world.ts";

export type EpisodeNode = { seed: number; city: number; sensors: Sensor[]; sensitivity: number };

export function planNodeEpisodes(node: EpisodeNode, from: number, to: number): Episode[] {
  const random = rng(node.seed + Math.floor(from / 3_600_000));
  const city = CITIES[node.city]!;
  const out: Episode[] = [];
  for (let t = from; t < to; t += 3_600_000) {
    const hour = Math.floor((((t / 3_600_000 + city.utcOffset) % 24) + 24) % 24);
    const mealTime = hour === 7 || hour === 12 || hour === 19;
    const chance = mealTime ? 0.45 : 0.06;
    if (random() > chance) continue;
    const pool = EPISODES.filter((episode) => (mealTime ? episode.meals : !episode.meals));
    const total = pool.reduce((sum, episode) => sum + episode.weight, 0);
    let roll = random() * total;
    const kind = pool.find((episode) => (roll -= episode.weight) <= 0) ?? pool[0]!;
    const start = t + random() * 3_000_000;
    const minutes = between(random, kind.minutes);
    const gain: Partial<Record<Sensor, number>> = {};
    for (const sensor of node.sensors) gain[sensor] = 1 + (between(random, kind.gain[sensor]) - 1) * node.sensitivity;
    out.push({ start, end: start + minutes * 60_000, label: kind.label, gain });
  }
  return out;
}
