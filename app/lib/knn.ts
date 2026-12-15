// k-nearest-neighbour smell classifier trained on community-labelled events.
// Small, transparent, and honest about how good it is (leave-one-out accuracy).

export type Example = { features: number[]; label: string };

export const SMELL_LABELS = [
  "Alcohol / sanitizer",
  "Smoke",
  "Cooking",
  "Perfume / scent",
  "Cleaning product",
  "Fuel / solvent",
  "Outdoor / traffic air",
  "Other",
] as const;

export const MIN_EXAMPLES = 5;

function standardize(examples: Example[]): { mean: number[]; std: number[] } {
  const dims = examples[0]?.features.length ?? 0;
  const mean = Array.from({ length: dims }, (_, d) => examples.reduce((sum, e) => sum + e.features[d]!, 0) / examples.length);
  const std = Array.from({ length: dims }, (_, d) => {
    const variance = examples.reduce((sum, e) => sum + (e.features[d]! - mean[d]!) ** 2, 0) / examples.length;
    return Math.sqrt(variance) || 1;
  });
  return { mean, std };
}

function distance(a: number[], b: number[], scale: { mean: number[]; std: number[] }): number {
  return Math.sqrt(a.reduce((sum, value, d) => sum + ((value - b[d]!) / scale.std[d]!) ** 2, 0));
}

/** Predicts a label with a confidence (share of the k neighbours that agree), or null if there's too little data. */
export function predict(
  examples: Example[],
  features: number[],
  k = 3,
  minExamples = MIN_EXAMPLES,
): { label: string; confidence: number } | null {
  if (examples.length < minExamples) return null;
  const scale = standardize(examples);
  const nearest = examples
    .map((example) => ({ label: example.label, d: distance(example.features, features, scale) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.min(k, examples.length));
  const votes = new Map<string, number>();
  for (const item of nearest) votes.set(item.label, (votes.get(item.label) ?? 0) + 1 / (1 + item.d));
  const [label, weight] = [...votes].sort((a, b) => b[1] - a[1])[0]!;
  const total = [...votes.values()].reduce((sum, value) => sum + value, 0);
  return { label, confidence: weight / total };
}

/** Leave-one-out accuracy: predict each example from all the others. Null below the minimum. */
export function leaveOneOutAccuracy(examples: Example[], k = 3): number | null {
  if (examples.length < MIN_EXAMPLES + 1) return null;
  let correct = 0;
  examples.forEach((example, index) => {
    const rest = examples.filter((_, i) => i !== index);
    if (predict(rest, example.features, k)?.label === example.label) correct += 1;
  });
  return correct / examples.length;
}
