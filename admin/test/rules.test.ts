import { describe, expect, it } from "vitest";

import {
  delegationSpan,
  email,
  endBeforeStart,
  httpsUrl,
  isValidNationalId,
  isValidPassport,
  maxLength,
  normalizeIdNumber,
  normalizePhone,
  programCode,
  range,
  required,
  twoFactorCode,
} from "@/lib/rules";

// The same cases as backend/Aiaetar.WebAPI.Tests/Unit/Services/PersonalDataRulesTests.cs, plus the rules the forms
// mirror from the validators. The point of this file is drift: if a client mirror stops agreeing with the server, a
// test fails here instead of a form refusing a value the API accepts (or letting one through that it refuses).

describe("national ID", () => {
  it("accepts a real birth date and a governorate in the list", () => {
    expect(isValidNationalId("29506152101238")).toBe(true);
    expect(isValidNationalId("30001010101026")).toBe(true);
  });

  it("rejects the ids the API rejects", () => {
    expect(isValidNationalId("12345678901234")).toBe(false); // century digit 1
    expect(isValidNationalId("29502302101238")).toBe(false); // 30 February
    expect(isValidNationalId("29506159901238")).toBe(false); // governorate 99
    expect(isValidNationalId("2950615210123")).toBe(false); // 13 digits
    expect(isValidNationalId("2950615210123X")).toBe(false);
  });

  it("ignores formatting the way the API does", () => {
    expect(normalizeIdNumber("NationalId", "2950 6152-101 238")).toBe("29506152101238");
  });
});

describe("phone", () => {
  it("normalizes to E.164 like PersonalDataRules.NormalizePhone", () => {
    expect(normalizePhone("0100 555 4433")).toBe("+201005554433");
    expect(normalizePhone("+20 100 555 4433")).toBe("+201005554433");
    expect(normalizePhone("00971501234567")).toBe("+971501234567");
    expect(normalizePhone("+966-50-123-4567")).toBe("+966501234567");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5551234")).toBeNull();
  });
});

describe("passport", () => {
  it("wants 6 to 20 letters and digits", () => {
    expect(isValidPassport(normalizeIdNumber("Passport", "a12345"))).toBe(true);
    expect(isValidPassport(normalizeIdNumber("Passport", "a1234"))).toBe(false);
    expect(isValidPassport("A".repeat(21))).toBe(false);
  });
});

describe("email", () => {
  // The drift that started this file: the person form used to require a dot in the domain, so it refused "a@b" while
  // the API's EmailAddress validator accepts it. One @, not first, not last, is the whole rule.
  it("accepts what .NET's EmailAddressAttribute accepts", () => {
    expect(email("a@b")).toBeNull();
    expect(email("ahmed@aiaetar.com")).toBeNull();
    expect(email("a.b+c@sub.domain.example")).toBeNull();
  });

  it("refuses what the API refuses", () => {
    expect(email("a@")).not.toBeNull();
    expect(email("@b")).not.toBeNull();
    expect(email("a@@b")).not.toBeNull();
    expect(email("no-at-sign")).not.toBeNull();
  });

  it("caps at 256 characters", () => {
    expect(email(`${"a".repeat(260)}@b.c`)).not.toBeNull();
  });
});

describe("two-factor code", () => {
  it("accepts six digits with the spaces an authenticator app shows", () => {
    expect(twoFactorCode("123456")).toBeNull();
    expect(twoFactorCode("123 456")).toBeNull();
    expect(twoFactorCode("123-456")).toBeNull();
  });

  it("refuses anything else", () => {
    expect(twoFactorCode("12345")).not.toBeNull();
    expect(twoFactorCode("1234567")).not.toBeNull();
    expect(twoFactorCode("abcdef")).not.toBeNull();
    expect(twoFactorCode("")).not.toBeNull();
  });
});

describe("the rest of the mirrors", () => {
  it("required trims", () => {
    expect(required("  ")).not.toBeNull();
    expect(required("x")).toBeNull();
  });

  it("maxLength carries the server's number", () => {
    expect(maxLength("abc", 3)).toBeNull();
    expect(maxLength("abcd", 3)).toEqual({ key: "maxLength", values: { max: 3 } });
  });

  it("program code is 3 to 32 letters, digits and dashes", () => {
    expect(programCode("PRG-DIP-001")).toBeNull();
    expect(programCode("PR")).not.toBeNull();
    expect(programCode("PRG DIP")).not.toBeNull();
  });

  it("https URL needs a scheme, https and a host", () => {
    expect(httpsUrl("https://aiaetar.com")).toBeNull();
    expect(httpsUrl("http://aiaetar.com")).not.toBeNull();
    expect(httpsUrl("aiaetar.com")).not.toBeNull();
    expect(httpsUrl("http://127.0.0.1:3000/verify")).toBeNull();
    expect(httpsUrl("http://localhost/verify")).toBeNull();
    expect(httpsUrl("http://localhost.aiaetar.com/verify")).not.toBeNull();
  });

  it("range is inclusive and lets an empty value through", () => {
    expect(range("1", 1, 10)).toBeNull();
    expect(range("10", 1, 10)).toBeNull();
    expect(range("11", 1, 10)).not.toBeNull();
    expect(range("", 1, 10)).toBeNull();
  });

  it("a delegation runs up to 30 days and ends after it starts", () => {
    expect(delegationSpan("2026-12-06", "2027-01-05")).toBeNull();
    expect(delegationSpan("2026-12-06", "2027-01-06")).not.toBeNull();
    expect(endBeforeStart("2026-12-06", "2026-12-05")).not.toBeNull();
  });
});
