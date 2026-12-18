import type { ApiResult } from "./api";

// The API refuses a request with `errors` keyed by the JSON field name it refused, camelCased to match what the
// form sent ("email", "fullName", "fields"), and each key holds every message for that field. One field, one
// message: the first the API gives is the one the field shows.

export const firstError = (result: ApiResult<unknown>, fallback: string): string =>
  Object.values(result.errors ?? {}).flat()[0] || result.message || (result.statusCode ? `${fallback} (${result.statusCode})` : fallback);

// Only the fields this form knows about, so an error the form cannot show is never swallowed silently: the caller
// falls back to the toast when nothing maps.
export function errorsFor(result: ApiResult<unknown>, fields: string[]): Record<string, string> {
  const all = result.errors ?? {};
  const mapped: Record<string, string> = {};
  for (const field of fields) {
    const message = all[field]?.[0];
    if (message) mapped[field] = message;
  }
  return mapped;
}

// Puts the caret on the first field the API refused, the way the prototype does, so the officer is not left
// reading a message about a field that is off screen.
export function focusFirst(errors: Record<string, string>, prefix = "f") {
  const first = Object.keys(errors)[0];
  if (!first || typeof document === "undefined") return;
  const element = document.getElementById(`${prefix}-${first}`);
  if (!element) return;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
  element.focus({ preventScroll: true });
}
