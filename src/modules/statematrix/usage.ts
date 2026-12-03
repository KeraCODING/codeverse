/** Bytes used in localStorage, grouped by key prefix (gc.studio, gc.mentor, …). Pure, tested. */
export function storageUsage(entries: [string, string][]): [string, number][] {
  const m = new Map<string, number>();
  for (const [k, v] of entries) {
    const g = k.split(/[.:]/).slice(0, 2).join(".");
    m.set(g, (m.get(g) ?? 0) + (k.length + v.length) * 2);
  }
  return [...m].sort((a, b) => b[1] - a[1]);
}
