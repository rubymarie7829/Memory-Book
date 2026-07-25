/** Tiny className joiner (avoids a dependency for the scaffold). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Human-friendly life-span line, e.g. "1932 – 2019" or "b. 1932". */
export function formatLifespan(birth: string | null, death: string | null): string {
  const by = birth ? new Date(birth).getUTCFullYear() : null;
  const dy = death ? new Date(death).getUTCFullYear() : null;
  if (by && dy) return `${by} – ${dy}`;
  if (by) return `b. ${by}`;
  if (dy) return `d. ${dy}`;
  return "";
}

/** Format a timeline date honoring precision. */
export function formatEventDate(
  date: string | null,
  precision: "day" | "month" | "year" | "approx",
): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  switch (precision) {
    case "year":
      return String(d.getUTCFullYear());
    case "month":
      return d.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    case "approx":
      return `~${d.getUTCFullYear()}`;
    default:
      return d.toLocaleString("en-US", { dateStyle: "long", timeZone: "UTC" } as Intl.DateTimeFormatOptions);
  }
}
