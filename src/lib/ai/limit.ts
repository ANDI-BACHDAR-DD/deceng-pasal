/** Lets each visitor ask only so often. The key belongs to the owner of the site, and a script could empty its quota in a minute. */
export function limiter(perVisitor: number, windowMs: number, forAll: number, dayMs = 86_400_000) {
  const visits = new Map<string, number[]>();
  let all: number[] = [];
  return function allow(visitor: string, now = Date.now()): boolean {
    all = all.filter((time) => now - time < dayMs);
    if (visits.size > 5000) for (const [key, times] of visits) if (times.every((time) => now - time >= windowMs)) visits.delete(key);
    const recent = (visits.get(visitor) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= perVisitor || all.length >= forAll) return false;
    visits.set(visitor, [...recent, now]);
    all.push(now);
    return true;
  };
}
