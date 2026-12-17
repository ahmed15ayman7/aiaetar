// The public site's mirrors of the rules its own server routes already state. Each one names where the rule lives, so
// the form refuses exactly what the route refuses: a mirror that is stricter blocks a visitor the route would accept,
// and one that is looser lets them reach a refusal the screen could have explained.
export type RuleError = { key: string; values?: Record<string, string | number> } | null;

const fail = (key: string, values?: Record<string, string | number>): RuleError => ({ key, values });

// app/api/contact/route.ts: every field is required.
export function required(value: string | null | undefined): RuleError {
  return value && value.trim() ? null : fail("required");
}

// app/api/contact/route.ts LIMITS: name 120, email 200, phone 40, message 4000.
export function maxLength(value: string | null | undefined, max: number): RuleError {
  return (value ?? "").length > max ? fail("maxLength", { max }) : null;
}

// The same expression the route tests with, so a visitor is never refused here for something the route would take.
export function email(value: string): RuleError {
  if (!value) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : fail("invalidEmail");
}

export function first(...errors: RuleError[]): RuleError {
  return errors.find((error) => error) ?? null;
}
