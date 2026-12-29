import { expect, it } from "vitest";

import { facing, fileName, previewable } from "@/lib/preview";

it("opens files and printed PDFs in the viewer, and leaves sheets and QR images alone", () => {
  for (const path of ["files/1", "certificates/1/pdf", "assessments/1/report", "assessments/1/measurement/report", "certificates/bulk-issues/1/minutes", "portal/manual/file", "portal/payments/1/file"])
    expect(previewable(`/api/backend/${path}`), path).toBe(true);
  for (const path of ["certificates/1/qr", "certificates/bulk-issues/1/errors", "certificates/bulk-issues/template", "team/1/photo", "public/magazine/assets/1"])
    expect(previewable(`/api/backend/${path}`), path).toBe(false);
  expect(previewable("/files/1")).toBe(false);
});

it("reads the file's name from the header", () => {
  expect(fileName("attachment; filename=\"=?utf-8?B?2K8=?=\"; filename*=UTF-8''%D8%AF%D9%84%D9%8A%D9%84.pdf")).toBe("دليل.pdf");
  expect(fileName('inline; filename="FAR-2026-001.pdf"')).toBe("FAR-2026-001.pdf");
  expect(fileName("attachment; filename=a.pdf; filename*=UTF-8''%E0%A4%A")).toBe("a.pdf");
  expect(fileName(null)).toBeNull();
});

it("shows the cover alone, then two pages at a time, and every page once", () => {
  expect([0, 1, 2].map((turned) => facing(turned, true, 5))).toEqual([[1], [2, 3], [4, 5]]);
  expect([0, 1, 2].map((turned) => facing(turned, false, 3))).toEqual([[1], [2], [3]]);
});
