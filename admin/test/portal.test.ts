import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import ar from "../messages/ar.json";
import en from "../messages/en.json";
import { canOpen, competence, daysUntil, dueSoon, plain, portalSections, type PortalSection } from "../src/lib/portal";

const open = (role: Parameters<typeof canOpen>[0]) => (Object.keys(portalSections) as PortalSection[]).filter((s) => canOpen(role, s));

describe("the facility portal", () => {
  it("offers each role its own pages", () => {
    expect(open("GeneralManager")).toHaveLength(12);
    expect(open("QualityManager")).not.toContain("payments");
    expect(open("QualityManager")).not.toContain("users");
    expect(open("DepartmentHead")).toEqual(["home", "findings", "assistant", "guides", "training"]);
    expect(open("Employee")).toEqual(["assistant", "guides", "training"]);
  });

  it("counts whole days, late ones below zero", () => {
    expect(daysUntil("2026-03-05T23:00:00Z", "2026-03-01")).toBe(4);
    expect(daysUntil("2026-02-27", "2026-03-01")).toBe(-2);
  });

  it("alerts to what is late or due within two weeks, not to what has no date", () => {
    const task = (id: string, dueOn: string | null) => ({ kind: "Finding" as const, id, title: id, dueOn });
    expect(dueSoon([task("late", "2026-02-01"), task("edge", "2026-03-15"), task("far", "2026-03-16"), task("none", null)], "2026-03-01").map((x) => x.id)).toEqual(["late", "edge"]);
  });

  it("matches Arabic whichever way it is typed", () => {
    expect(plain("إدارة الأغذِية")).toBe(plain("ادارة الاغذيه"));
  });

  it("maps finished against enrolled, and leaves out a department with nobody enrolled", () => {
    const training = {
      cohorts: [{ id: "a", program: "HACCP" }, { id: "b", program: "HACCP" }, { id: "c", program: "ISO" }] as never,
      trainees: [
        { id: "1", cohortId: "a", departmentId: "k", status: "Completed" }, { id: "2", cohortId: "b", departmentId: "k", status: "Registered" }, { id: "3", cohortId: "c", departmentId: null, status: "Completed" },
      ] as never,
    };
    const map = competence(training, [{ id: "k", name: "Kitchen" }, { id: "s", name: "Safety" }]);
    expect(map.programs).toEqual(["HACCP", "ISO"]);
    expect(map.rows).toEqual([{ department: { id: "k", name: "Kitchen" }, cells: [{ done: 1, all: 2 }, null] }]);
  });

  // Every fixed key a portal file asks its translator for exists, in both languages.
  it("has a wording for every key the portal uses", () => {
    const root = path.join(__dirname, "../src");
    const files = ["app/portal", "components/portal", "app/(public)/portal"].flatMap((d) => (readdirSync(path.join(root, d), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => path.join(root, d, f)));
    const missing: string[] = [];
    for (const file of files) {
      for (const block of readFileSync(file, "utf8").split(/^(?=(?:export (?:default )?)?(?:async )?function )/m)) {
        const names = [...block.matchAll(/const (\w+) = (?:await )?(?:use|get)Translations\("([\w.]+)"\)/g)];
        for (const [, name, space] of names) {
          for (const [, key] of block.matchAll(new RegExp(`(?<![\\w.])${name}\\("([\\w.]+)"`, "g"))) {
            for (const messages of [ar, en]) {
              const found = `${space}.${key}`.split(".").reduce<unknown>((at, part) => (at as Record<string, unknown> | undefined)?.[part], messages);
              if (typeof found !== "string") missing.push(`${path.basename(path.dirname(file))}/${path.basename(file)}: ${space}.${key}`);
            }
          }
        }
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
