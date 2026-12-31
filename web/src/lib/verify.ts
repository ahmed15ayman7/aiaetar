import { backend, callerHeaders } from "./backend";

// What the system's public verification endpoint returns. It never carries an ID number, a phone or a photo.
export type VerifiedCertificate = {
  verifyCode: string;
  serial: string;
  holderName: string;
  title: string;
  facilityName?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  suspendedAt?: string | null;
  revokedAt?: string | null;
  version: number;
  verifyUrl: string;
  pdfUrl?: string | null;
  previewUrl?: string | null;
  // The English copy of a certificate that has both; pdfUrl is then the Arabic.
  pdfEnUrl?: string | null;
  linkedInUrl?: string | null;
};

export type VerificationStatus =
  | "Valid"
  | "Expired"
  | "Suspended"
  | "Revoked"
  | "OlderVersion"
  | "NotFound"
  | "ChallengeRequired"
  | "Unavailable"
  | "Invalid";

export type VerifiedRecord = { status: VerificationStatus; certificate: VerifiedCertificate };

type ResultDto = { status: string; certificate: VerifiedCertificate | null };

// The QR path: /verify/{code} on this site calls it. 428 means the system wants a human check first.
export async function verifyByCode(code: string): Promise<{ status: VerificationStatus; records: VerifiedRecord[] }> {
  const result = await backend.get<ResultDto>(`/api/v1/public/verify/${encodeURIComponent(code)}`, await callerHeaders());
  if (!result.ok)
    return { status: result.status === 428 ? "ChallengeRequired" : "Unavailable", records: [] };
  // A success with no record says nothing about the code: the system could not answer for it.
  if (!result.data) return { status: "Unavailable", records: [] };

  const status = result.data.status as VerificationStatus;
  const certificate = result.data.certificate;
  return { status, records: certificate ? [{ status, certificate }] : [] };
}

// What the system says about any other document it issues: a transcript, a report or a facility's manual. The scope and the
// external fields come only with a certificate another body issued, which the institute registers.
export type VerifiedDocument = {
  status: "Valid" | "Expired" | "Withdrawn";
  kindName: string;
  kindNameAr: string;
  hasFile?: boolean;
  hasFileAr?: boolean;
  scope?: string | null;
  scopeAr?: string | null;
  externalIssuer?: string | null;
  externalNumber?: string | null;
  externalIssuedOn?: string | null;
  externalUrl?: string | null;
  title: string;
  titleAr?: string | null;
  holderName: string;
  number: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  disclaimer: string;
};

// The QR path of those documents: /verify/document/{code}. Only a 404 says there is no such document.
export async function verifyDocument(code: string): Promise<VerifiedDocument | "NotFound" | "Unavailable"> {
  const result = await backend.get<VerifiedDocument>(`/api/v1/public/documents/${encodeURIComponent(code)}`, await callerHeaders());
  if (!result.ok) return result.status === 404 ? "NotFound" : "Unavailable";
  return result.data ?? "Unavailable";
}

// Without the QR: a serial or an ID number, always with the holder's first name.
export async function searchCertificates(input: {
  serial?: string;
  idNumber?: string;
  firstName: string;
}): Promise<{ status: VerificationStatus; records: VerifiedRecord[] }> {
  const result = await backend.post<{ results: ResultDto[] }>("/api/v1/public/verify/search", {
    serial: input.serial || null,
    idNumber: input.idNumber || null,
    firstName: input.firstName,
  }, await callerHeaders());

  if (!result.ok) {
    if (result.status === 428) return { status: "ChallengeRequired", records: [] };
    if (result.status === 400) return { status: "Invalid", records: [] };
    return { status: "Unavailable", records: [] };
  }

  const records = (result.data?.results ?? [])
    .filter((r) => r.certificate !== null)
    .map((r) => ({ status: r.status as VerificationStatus, certificate: r.certificate as VerifiedCertificate }));

  return { status: records.length > 0 ? "Valid" : "NotFound", records };
}

// What the system says about a facility's qualification badge. It never carries the reason for a suspension or a withdrawal.
export type VerifiedBadge = {
  status: "Valid" | "Expired" | "Suspended" | "Withdrawn";
  facilityName?: string | null;
  field?: string | null;
  scope?: string | null;
  number?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  disclaimer: string;
};

// A badge's QR path: /verify/badge/{code}. Only a 404 says there is no such badge.
export async function verifyBadge(code: string): Promise<VerifiedBadge | "NotFound" | "Unavailable"> {
  const result = await backend.get<VerifiedBadge>(`/api/v1/public/badges/${encodeURIComponent(code)}`, await callerHeaders());
  if (!result.ok) return result.status === 404 ? "NotFound" : "Unavailable";
  return result.data ?? "Unavailable";
}
