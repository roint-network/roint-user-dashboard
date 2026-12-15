import "server-only";

import type { Db } from "mongodb";
import { leaveOneOutAccuracy, predict, type Example } from "./knn.ts";
import type { EventDoc } from "./network-db.ts";

const CACHE_MS = 60_000;
let cache: { at: number; examples: Example[] } | null = null;

/** All community-labelled events, as training examples. Cached for a minute. */
export async function trainingExamples(db: Db): Promise<Example[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.examples;
  const labelled = await db
    .collection<EventDoc>("events")
    .find({ label: { $ne: null } }, { projection: { features: 1, label: 1 } })
    .toArray();
  const examples = labelled.map((event) => ({ features: event.features, label: event.label!.name }));
  cache = { at: Date.now(), examples };
  return examples;
}

export function invalidateModel() {
  cache = null;
}

export async function predictSmell(db: Db, features: number[], minExamples?: number) {
  const examples = await trainingExamples(db);
  const result = predict(examples, features, 3, minExamples);
  return result ? { ...result, examples: examples.length } : null;
}

export async function modelReport(db: Db) {
  const examples = await trainingExamples(db);
  const perLabel = new Map<string, number>();
  for (const example of examples) perLabel.set(example.label, (perLabel.get(example.label) ?? 0) + 1);
  return {
    examples: examples.length,
    labels: [...perLabel].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    accuracy: leaveOneOutAccuracy(examples),
  };
}
