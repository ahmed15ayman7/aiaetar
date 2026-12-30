// The nine kinds of the register (DocumentKind on the backend). The first is generated from an enrollment, the second
// is a form filled in here, and the rest are prepared outside the system and arrive as a PDF.
export const documentKinds = [
  "ResultsTranscript",
  "ProfessionalAssessment",
  "ReadinessAssessment",
  "InternalAudit",
  "ImplementationSupport",
  "FollowUp",
  "Manual",
  "InstitutionalManual",
  "ExternalCertificate",
] as const;

export type DocumentKind = (typeof documentKinds)[number];

export const uploadedKinds: readonly DocumentKind[] = ["ReadinessAssessment", "InternalAudit", "ImplementationSupport", "FollowUp", "Manual", "InstitutionalManual", "ExternalCertificate"];

// An uploaded document's PDF in each language, as the API names them. One of the two is enough.
export const sourceFields = ["sourceFileId", "sourceFileArId"] as const;

export type SourceField = (typeof sourceFields)[number];

// The books and another body's certificate: their QR is printed inside them, so they are drafted before their PDF exists.
export const carriesQr = (kind: DocumentKind) => kind === "Manual" || kind === "InstitutionalManual" || kind === "ExternalCertificate";

// ExternalCertificateRules on the backend: the public page sends visitors to this link, so no other site is taken.
export const isIafLink = (value: string) => {
  if (!value) return true;
  const url = URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === "https:" && !url.port && !url.username && /(^|\.)iafcertsearch\.org$/.test(url.hostname);
};

export const isUploaded = (kind: string): kind is DocumentKind => uploadedKinds.includes(kind as DocumentKind);
