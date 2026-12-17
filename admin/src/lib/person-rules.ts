// The rules the API enforces for a person (Aiaetar.Services PeopleService/Rules), repeated here so the form
// refuses what the backend would refuse and says which field is wrong, instead of showing a 422 for a field the
// person cannot see. Anything else the API checks (a duplicate ID, the encrypted columns) stays the API's.
import { email as emailRule } from "./rules";

export type PersonDraft = {
  fullName: string;
  fullNameAr: string;
  idDocumentType: string;
  idNumber: string;
  nationality: string;
  phone: string;
  email: string;
  role: string;
};

export const idDocumentTypes = ["NationalId", "Passport"] as const;
export const personRoles = ["Trainee", "Trainer", "Staff"] as const;

const latinName = /^[A-Za-z][A-Za-z .'\-]*$/;
const arabicName = /^[\u0600-\u06FF ]+$/;

// The governorate codes an Egyptian national ID may carry (the same list the API holds).
const governorates = new Set([
  "01", "02", "03", "04", "11", "12", "13", "14", "15", "16", "17", "18", "19",
  "21", "22", "23", "24", "25", "26", "27", "28", "29", "31", "32", "33", "34", "35", "88",
]);

export const normalizeIdNumber = (type: string, value: string) =>
  type === "NationalId" ? value.replace(/\D/g, "") : value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

// 14 digits: century digit, birth date, governorate, serial. The API derives the birth date and gender from it.
export function isValidNationalId(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 14) return false;
  const century = digits[0] === "2" ? 1900 : digits[0] === "3" ? 2000 : 0;
  if (!century || !governorates.has(digits.slice(7, 9))) return false;
  const year = century + Number(digits.slice(1, 3));
  const month = Number(digits.slice(3, 5));
  const day = Number(digits.slice(5, 7));
  if (month < 1 || month > 12) return false;
  const daysInMonth = new Date(year, month, 0).getDate();
  return day >= 1 && day <= daysInMonth;
}

export const isValidPassport = (normalized: string) => normalized.length >= 6 && normalized.length <= 20;

// E.164, the shape the API stores: Egyptian mobiles may be typed locally (01xxxxxxxxx).
export function normalizePhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+") && digits.length === 11 && digits.startsWith("01")) digits = "20" + digits.slice(1);
  else if (!trimmed.startsWith("+")) return null;
  return digits.length >= 8 && digits.length <= 15 ? "+" + digits : null;
}

// The first problem to show, as a message key, or null when the draft is ready to send.
export function validatePerson(draft: PersonDraft): string | null {
  const trainee = draft.role === "Trainee";
  if (!draft.fullName) return "errName";
  if (draft.fullName.length > 200 || !latinName.test(draft.fullName)) return "errName";
  if (trainee && !draft.fullNameAr) return "errNameArRequired";
  if (draft.fullNameAr && (draft.fullNameAr.length > 200 || !arabicName.test(draft.fullNameAr))) return "errNameArChars";

  if (trainee && !draft.idNumber) return "errIdRequired";
  if (draft.idNumber.length > 40) return "errIdRequired";
  if (draft.idNumber && draft.idDocumentType === "NationalId" && !isValidNationalId(draft.idNumber)) return "errNationalId";
  if (draft.idNumber && draft.idDocumentType === "Passport" && !isValidPassport(normalizeIdNumber("Passport", draft.idNumber))) return "errPassport";

  if (!/^[A-Za-z]{2}$/.test(draft.nationality)) return "errNationality";
  if (draft.idDocumentType === "NationalId" && draft.nationality.toUpperCase() !== "EG") return "errNationality";

  if (trainee && !draft.phone) return "errPhone";
  if (draft.phone && !normalizePhone(draft.phone)) return "errPhone";
  if (trainee && !draft.email) return "errEmail";
  // rules.ts holds the API's own email rule (.NET's EmailAddressAttribute, which needs no dot in the domain); the
  // stricter shape that used to sit here refused addresses the API accepts.
  if (draft.email && emailRule(draft.email)) return "errEmail";

  if (!draft.role) return "errRole";
  return null;
}
