// Client mirrors of the API's rules. Every function here copies a rule the API already states, and names where the
// server states it, so the form refuses exactly what the API refuses: a mirror that is stricter blocks a value the
// API would take, and one that is looser lets the officer reach a 422 on a field the screen could have explained.
// The message keys are the API's own validation messages (messages/{ar,en}.json, namespace "validation"), worded the
// same as SharedResource.resx, so the sentence is identical whether the client or the server refused the value.
import { isValidNationalId, isValidPassport, normalizeIdNumber, normalizePhone } from "./person-rules";

export type RuleError = { key: string; values?: Record<string, string | number> } | null;

const fail = (key: string, values?: Record<string, string | number>): RuleError => ({ key, values });

// Validation.Required: every NotEmpty() in Aiaetar.Services/Validators.
export function required(value: string | null | undefined): RuleError {
  return value && value.trim() ? null : fail("required");
}

// Validation.MaxLength, with the same number the server's rule carries.
export function maxLength(value: string | null | undefined, max: number): RuleError {
  return (value ?? "").length > max ? fail("maxLength", { max }) : null;
}

// Validation.InvalidEmail: .NET's EmailAddressAttribute, which FluentValidation's EmailAddress() calls. It accepts
// anything with exactly one @ that is neither the first nor the last character, so a stricter regex here (the old
// person form wanted a dot in the domain) would refuse addresses the API takes.
export function email(value: string, max = 256): RuleError {
  if (!value) return null;
  const at = value.indexOf("@");
  if (at <= 0 || at === value.length - 1 || at !== value.lastIndexOf("@")) return fail("invalidEmail");
  return maxLength(value, max);
}

// Validation.LatinName and Validation.ArabicName: the two Matches() rules on person names.
export const latinName = /^[A-Za-z][A-Za-z .'\-]*$/;
export const arabicName = /^[\u0600-\u06FF ]+$/;

// Validation.TwoFactorCodeFormat: TwoFactorCodeRules.IsSixDigits strips spaces and dashes, because that is how an
// authenticator app shows the code ("123 456"), and then wants exactly six digits.
export function twoFactorCode(value: string | null | undefined): RuleError {
  const cleaned = (value ?? "").replace(/[ -]/g, "");
  return /^\d{6}$/.test(cleaned) ? null : fail("twoFactorCodeFormat");
}

// Validation.InvalidNationalId, Validation.InvalidPassport, Validation.InvalidNationality: the 14-digit national ID
// rule (century digit, real birth date, governorate in the fixed list) lives in person-rules.ts with the rest of the
// person rules, and is re-exported here so a form has one import for every mirror.
export { isValidNationalId, isValidPassport, normalizeIdNumber, normalizePhone };

export function nationalId(value: string): RuleError {
  return isValidNationalId(value) ? null : fail("invalidNationalId");
}

export function passport(value: string): RuleError {
  return isValidPassport(normalizeIdNumber("Passport", value)) ? null : fail("invalidPassport");
}

export function phone(value: string): RuleError {
  return normalizePhone(value) ? null : fail("invalidPhone");
}

// Validation.ProgramCode: ^[A-Za-z0-9-]{3,32}$ (ProgramFieldsValidator).
export function programCode(value: string): RuleError {
  return /^[A-Za-z0-9-]{3,32}$/.test(value) ? null : fail("programCode");
}

// Documents.CodeInvalid: CreateCertificateDraftDtoValidator, ten Crockford Base32 characters (no I, L, O or U).
export function printedCode(value: string): RuleError {
  return /^\s*[0-9A-HJKMNP-TV-Z]{10}\s*$/i.test(value) ? null : fail("printedCode");
}

// Validation.InvalidUrl: absolute, https, with a host (SystemSettingsValidators.BeAnAbsoluteHttpsUrl).
export function httpsUrl(value: string): RuleError {
  try {
    const url = new URL(value);
    // Plain http only on this machine, the local stack's public site (the API's rule, mirrored).
    const local = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || local) && Boolean(url.hostname) ? null : fail("invalidUrl");
  } catch {
    return fail("invalidUrl");
  }
}

// Validation.Range: InclusiveBetween on a number.
export function range(value: string | number | null | undefined, min: number, max: number): RuleError {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? null : fail("range", { min, max });
}

// Validation.SessionMinutes: UpdateSystemSettingsDtoValidator.MinSessionMinutes..MaxSessionMinutes.
export const sessionMinutes = { min: 15, max: 525_600 };

// Validation.EndBeforeStart, Validation.EndInPast, Validation.DelegationTooLong: the date-span rules.
export function endBeforeStart(start: string, end: string): RuleError {
  return start && end && end < start ? fail("endBeforeStart") : null;
}

export function endInPast(end: string, now = new Date()): RuleError {
  return end && new Date(end) <= now ? fail("endInPast") : null;
}

// DelegationService.MaxDays, mirrored from the server's constant.
export const delegationMaxDays = 30;

export function delegationSpan(start: string, end: string): RuleError {
  if (!start || !end) return null;
  const days = (new Date(end).getTime() - new Date(start).getTime()) / 86_400_000;
  return days > delegationMaxDays ? fail("delegationTooLong", { days: delegationMaxDays }) : null;
}

// The first rule that failed, so a field shows one message rather than a list.
export function first(...errors: RuleError[]): RuleError {
  return errors.find((error) => error !== null) ?? null;
}
