export const say = (status: number, message: string) => Response.json({ message }, { status, headers: { "cache-control": "no-store" } });

/** Only pages of this site may ask. Browsers write these headers themselves. */
export function fromThisSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  if (site !== null && site !== "same-origin") return false;
  if (origin === null) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
export const visitorOf = (request: Request): string => request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
