// Dates and paging links shared by the registers. The backend sends ISO strings; the UI shows the day, or the minute
// where the exact time matters (a schedule, a decision).

export const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : "—");

export const dateTime = (iso?: string | null) => (iso ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : "—");

// The register's filters live in the URL (a filtered view can be shared), so paging is a link, not state.
export function pageHref(path: string, filters: Record<string, string | undefined>, page: number) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page: undefined })) if (value) next.set(key, value);
  if (page > 1) next.set("page", String(page));
  return next.size ? `${path}?${next}` : path;
}

export function filterHref(path: string, filters: Record<string, string | undefined>, change: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page: undefined, ...change })) if (value) next.set(key, value);
  return next.size ? `${path}?${next}` : path;
}

export const pageNumber = (page?: string) => Math.max(1, Number(page) || 1);

// A badge renews before its year is up; renewal starts where the current validity ends, so early costs nothing.
export function withinDays(iso: string | null | undefined, days: number) {
  if (!iso) return false;
  return new Date(iso).getTime() <= Date.now() + days * 24 * 60 * 60 * 1000;
}

// A phone number as a visitor typed it, in the form wa.me wants: digits only, country code first. A number that
// starts with a single 0 is a local Egyptian one. Null when there are too few digits to be a number.
export function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "20");
  return digits.length >= 8 ? digits : null;
}
