import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import { notificationLabel, notificationLabelKey, type NotificationTranslator } from "@/lib/notification-label";

import ar from "../messages/ar.json";
import en from "../messages/en.json";

// What the bell shows for a notification. The bug this file exists for: every row rendered its raw type
// ("certificate.submitted") because messages filed the sentences under dotted keys, which next-intl reads as a path.
// So the assertions are about the sentence a person reads, never about the key: a label that equals the type, keeps a
// placeholder, or carries the word "types" fails here.

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const typesFile = path.join(
  root,
  "backend/Aiaetar.Services/Services/InAppNotificationService/InAppNotificationTypes.cs",
);

// The API's own list, read from the C# rather than copied: a type added there without a sentence in both languages
// fails this test, which is the drift the bell cannot show by itself.
const backendTypes = [...readFileSync(typesFile, "utf8").matchAll(/public const string \w+ = "([^"]+)";/g)].map(
  (match) => match[1]!,
);

// Every value the sentences ask for, so a rendered label has nothing left to fill in.
const payload: Record<string, string> = {
  name: "Mona Adel",
  serial: "AIA-2026-000123",
  reason: "The hours were wrong.",
  title: "Leadership essentials",
  cohort: "C-2026-01",
  amount: "2,500 EGP",
  tracking: "ART-2026-0042",
  tried: "AIA-2026-000999",
  email: "mona@example.com",
  excerpt: "I would like to know when the next intake starts",
  count: "12",
  failed: "0",
  template: "certificate.approved",
};

const locales = [
  { locale: "en", messages: en, contact: "A message came in from Mona Adel (mona@example.com): I would like to know when the next intake starts" },
  { locale: "ar", messages: ar, contact: "وصلت رسالة من Mona Adel (mona@example.com): I would like to know when the next intake starts" },
] as const;

describe("notification labels", () => {
  it("reads the API's types from the backend", () => {
    expect(backendTypes.length).toBeGreaterThanOrEqual(11);
    expect(backendTypes).toContain("contact.received");
  });

  for (const { locale, messages, contact } of locales) {
    describe(locale, () => {
      // The bell reads its sentences inside the "notifications" namespace, so the test does too. The cast is only for
      // the key type: createTranslator's keys are a literal union of the message file's paths, and this test asks for
      // them by a type the API sends at runtime.
      const t = createTranslator({ locale, messages, namespace: "notifications" }) as unknown as NotificationTranslator;

      it("gives every type the API can raise its own sentence", () => {
        for (const type of backendTypes) {
          const label = notificationLabel(t, { type, payload });
          expect(label, type).not.toBe(type);
          expect(label, type).not.toContain("types.");
          expect(label, type).not.toMatch(/\{[a-zA-Z]+\}/);
          expect(label.length, type).toBeGreaterThan(10);
        }
      });

      it("shows the contact message as the sentence it is", () => {
        expect(notificationLabel(t, { type: "contact.received", payload })).toBe(contact);
      });

      it("files the sentences under the type's own path, with no dotted keys left", () => {
        expect(backendTypes.map(notificationLabelKey).sort()).toEqual(
          backendTypes.map((type) => `types.${type}`).sort(),
        );
        for (const [module, leaves] of Object.entries(messages.notifications.types)) {
          expect(module, "a module is one segment of a type").not.toContain(".");
          for (const leaf of Object.keys(leaves)) expect(leaf).not.toContain(".");
        }
      });

      it("has no sentence for a type the API does not raise", () => {
        const filed = Object.entries(messages.notifications.types).flatMap(([module, leaves]) =>
          Object.keys(leaves).map((leaf) => `${module}.${leaf}`),
        );
        expect(filed.sort()).toEqual([...backendTypes].sort());
      });

      it("still reads as a sentence when the API left a value out (a draft has no serial yet)", () => {
        for (const type of backendTypes) {
          const label = notificationLabel(t, { type, payload: { name: "Mona Adel" } });
          expect(label).not.toBe(type);
          expect(label).not.toContain("types");
          expect(label).not.toMatch(/\{\w+\}/);
        }
      });

      it("shows the type itself when there is no sentence for it", () => {
        expect(notificationLabel(t, { type: "certificate.approved", payload })).toBe("certificate.approved");
      });
    });
  }
});
