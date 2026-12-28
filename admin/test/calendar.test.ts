import { describe, expect, it } from "vitest";

import { addDays, addMonths, isDate, monthDays, weekday } from "@/lib/calendar";

describe("calendar", () => {
  it("takes only a real day", () => {
    expect(["2026-12-28", "2028-02-29"].every(isDate)).toBe(true);
    expect(["", "2026-1-5", "2026-02-30", "2027-02-29", "2026-13-01", "28/12/2026"].some(isDate)).toBe(false);
  });

  it("steps over month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });

  it("starts the week on Saturday", () => {
    expect(weekday("2026-12-26")).toBe(0);
    const days = monthDays("2026-12-28");
    expect([days[0], days[3], days.length]).toEqual(["2026-11-28", "2026-12-01", 42]);
  });
});
