import { headers } from "next/headers";

import { backend } from "./backend";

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

// This app calls the system from its own server, so the visitor's address has to be carried across by hand. Without
// it every visitor arrives as the web container and they all share one rate-limit bucket and one failure counter.
// The system trusts these headers from inside the network, the same way the admin's server routes send them.
async function callerHeaders(): Promise<Record<string, string>> {
  const incoming = await headers();
  const out: Record<string, string> = {};
  for (const name of ["x-forwarded-for", "x-real-ip", "user-agent"]) {
    const value = incoming.get(name);
    if (value) out[name] = value;
  }
  return out;
}

// The QR path: /verify/{code} on this site calls it. 428 means the system wants a human check first.
export async function verifyByCode(code: string): Promise<{ status: VerificationStatus; records: VerifiedRecord[] }> {
  const result = await backend.get<ResultDto>(`/api/v1/public/verify/${encodeURIComponent(code)}`, await callerHeaders());
  if (!result.ok)
    return { status: result.status === 428 ? "ChallengeRequired" : "Unavailable", records: [] };

  const status = result.data.status as VerificationStatus;
  const certificate = result.data.certificate;
  return { status, records: certificate ? [{ status, certificate }] : [] };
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

  const records = (result.data.results ?? [])
    .filter((r) => r.certificate !== null)
    .map((r) => ({ status: r.status as VerificationStatus, certificate: r.certificate as VerifiedCertificate }));

  return { status: records.length > 0 ? "Valid" : "NotFound", records };
}
