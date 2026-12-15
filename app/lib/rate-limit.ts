// A small in-memory limit per key (an IP) and window, for public forms. Nothing is stored.

export function rateLimiter(max: number, windowMs: number) {
  const recent = new Map<string, { count: number; until: number }>();
  return (key: string | null): boolean => {
    if (!key) return false;
    const now = Date.now();
    if (recent.size > 5000) for (const [k, value] of recent) if (value.until < now) recent.delete(k);
    const entry = recent.get(key);
    if (!entry || entry.until < now) {
      recent.set(key, { count: 1, until: now + windowMs });
      return false;
    }
    entry.count += 1;
    return entry.count > max;
  };
}
